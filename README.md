# DemandesPro — application complète (Angular 22 + Django REST Framework)

DemandesPro est le projet fil rouge du cours Angular (méthode ADDIE) : un portail de dépôt et de suivi
de demandes administratives. Ce monorepo réunit :

| Dossier | Contenu |
| --- | --- |
| `frontend/` | Application Angular 22 (signals, Signal Forms, `httpResource`, NgRx SignalStore, Vitest) |
| `backend/` | API Django 5.2 LTS + Django REST Framework, authentification JWT, rôles, PostgreSQL en production |
| `docker-compose.yml` | PostgreSQL + API + frontend servi par nginx, en une commande |
| `.github/workflows/ci.yml` | Tests backend, lint + tests + build frontend, puis images Docker |

## Lancer en développement (deux terminaux)

Prérequis : Python 3.12 ou plus récent, Node 22 ou plus récent.

**Terminal 1 : l'API Django (port 8000)**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows : .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo         # comptes de démonstration + 8 demandes
python manage.py runserver
```

**Terminal 2 : Angular (port 4200)**

```bash
cd frontend
npm install
npm start
```

Ouvrir http://localhost:4200. Le proxy d'Angular relaie `/api` vers Django : pas de configuration CORS.

| Compte | Mot de passe | Rôle | Droits |
| --- | --- | --- | --- |
| `agent` | `demo` | Agent | Lire, déposer, modifier ses demandes non traitées |
| `valideur` | `demo` | Valideur | En plus : valider ou rejeter, tableau de bord |
| `admin` | `demo` | Administrateur | Tout, y compris l'admin Django (http://localhost:8000/admin) |

Documentation interactive de l'API : http://localhost:8000/api/docs

## Lancer avec Docker Compose

```bash
cp .env.example .env               # puis remplacez la clé et le mot de passe
docker compose up --build
docker compose exec backend python manage.py seed_demo --force   # la première fois
```

Application : http://localhost:8080 · API : http://localhost:8080/api/docs · Admin : http://localhost:8000/admin

## L'API

| Méthode | URL | Rôle |
| --- | --- | --- |
| POST | `/api/auth/token` | `{ username, password }` → `{ access, refresh }` (jeton d'accès valable 15 min) |
| POST | `/api/auth/token/refresh` | `{ refresh }` → `{ access }` |
| GET | `/api/auth/moi` | `{ nom, role }` de l'utilisateur connecté |
| GET | `/api/demandes` | Liste ; `?statut=soumise`, `?search=bourse`, `?ordering=-montant` |
| POST | `/api/demandes` | Dépôt (le serveur fixe l'id, la date et l'auteur) |
| GET, PATCH, DELETE | `/api/demandes/<id>` | Détail, modification, suppression ; un rejet exige `motifRejet` (10 caractères min.) |
| GET | `/api/demandes/statistiques` | Totaux, montants, répartition par statut et par mois (en cache 60 s) |
| POST | `/api/demandes/export` | Lance l'export CSV en arrière-plan (valideurs) ; répond 202 et l'id de la tâche |
| GET | `/api/taches/<id>` | État de la tâche : PENDING, STARTED, SUCCESS, FAILURE ; lien de téléchargement |
| GET | `/api/exports/<fichier>` | Téléchargement du CSV (valideurs) |
| GET | `/api/demandes/<id>/historique` | Dépôt et décisions : action, auteur, commentaire, date |

Le JSON suit exactement l'interface TypeScript `Demande` du frontend (`dateDepot` en camelCase, `id` en UUID).

## Règles métier appliquées par le serveur

Le frontend masque les boutons selon le rôle, mais c'est le serveur qui décide (module 3.5) :

- toute requête sans jeton valide reçoit 401 ;
- seul un valideur ou un admin peut passer une demande à « validée » ou « rejetée », y compris à la création ;
- une demande traitée ne peut plus changer de décision ;
- un agent ne modifie que ses propres demandes tant qu'elles ne sont pas traitées ;
- chaque décision enregistre qui l'a prise et quand (`traitee_par`, `traitee_le`) ;
- rejeter exige un motif d'au moins 10 caractères, visible par l'agent ;
- le dépôt et chaque décision sont tracés dans un historique (`Evenement`).

## Tests

```bash
cd backend && python manage.py test        # 45 tests : authentification, rôles, filtres, recherche, rejet motivé, historique, cache, limite de connexion, tâches Celery, CORS
cd frontend && npx ng test --watch=false   # 22 tests : composants, store, API, connexion JWT, rafraîchissement, rejet motivé
```

## Redis : cache et limite de connexion

Avec `REDIS_URL` (par exemple `redis://localhost:6379/0`), Django utilise Redis comme cache ; sans, un cache en mémoire.

- `GET /api/demandes/statistiques` est gardé 60 s ; toute création, modification ou suppression de demande efface la clé (après le commit).
- `POST /api/auth/token` est limité à 5 tentatives par minute et par IP (`DJANGO_THROTTLE_CONNEXION`). Avec Redis, le compteur est commun à tous les workers gunicorn ; en mémoire, chaque worker a le sien.
- Si Redis tombe, l'API continue : statistiques calculées sans cache, limite de connexion suspendue, créations toujours en 201.
- Attention : `QuerySet.update()` et `bulk_create()` ne déclenchent pas les signaux, donc n'effacent pas la clé.

## Celery : tâches en arrière-plan

Avec `CELERY_BROKER_URL` (Redis), les tâches partent vers un worker ; sans, elles s'exécutent tout de suite dans le processus (tests, poste sans Redis).

```bash
celery -A config worker -l info      # exécute les tâches
celery -A config beat -l info        # déclenche les tâches planifiées (un seul beat)
```

| Tâche | Quand | Ce qu'elle fait |
|---|---|---|
| `notifier_decision` | après le commit d'une validation ou d'un rejet | e-mail au demandeur ; réessaie 4 fois (5 s, 10 s, 20 s, 40 s) si le SMTP ne répond pas |
| `exporter_csv` | `POST /api/demandes/export` | toutes les demandes dans un CSV, suivi par `/api/taches/<id>` |
| `relancer_demandes_en_attente` | beat, 8 h, dimanche → jeudi | résumé aux valideurs des demandes soumises depuis plus de 7 jours |
| `purger_exports` | beat, 3 h 30 | supprime les CSV de plus de 24 h |

Règles suivies : on passe des **id**, jamais des objets ; on envoie la tâche **après le commit** (`transaction.on_commit`) ; `CELERY_TASK_TRACK_STARTED` pour distinguer « en cours » de « inconnue ».

## CORS

Angular et l'API ont **la même origine** dans les trois montages du projet : `ng serve` (proxy `/api` → `localhost:8000`), Docker Compose et le serveur (nginx relaie `/api`). Aucun CORS n'est donc nécessaire, et `DJANGO_CORS_ALLOWED_ORIGINS` reste vide.

Si une **autre origine** doit appeler l'API (un portail sur un autre domaine, un front servi ailleurs) :

```bash
DJANGO_CORS_ALLOWED_ORIGINS=https://portail.example.dz,https://admin.example.dz
```

- Une origine = schéma + hôte + port, **sans** `/` final (sinon `corsheaders.E014`). `localhost` et `127.0.0.1` sont deux origines différentes.
- Déclarer CORS à **un seul endroit** : Django (`django-cors-headers`) ou nginx, jamais les deux (en-tête en double, refusé par le navigateur).
- `Content-Disposition` est exposé pour que le JavaScript lise le nom du fichier exporté.
- CORS protège les utilisateurs d'un navigateur, pas l'API : `curl` l'ignore. L'authentification et les permissions restent indispensables.

## Déploiement sur un serveur Linux

Guide pas à pas (PostgreSQL, gunicorn, nginx, build Angular, sauvegarde) : [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md).
Fichiers prêts à l'emploi dans `deploy/` (nginx HTTP et HTTPS, service systemd, script de sauvegarde, modèle `.env.prod`).

## Pour aller plus loin (exercices du niveau 3)

- Pagination serveur (`PageNumberPagination`) et adaptation de `liste-demandes.ts`.
- Jetons dans un cookie HttpOnly au lieu de `sessionStorage`.
- Pièces jointes (`FileField`) avec téléversement depuis le formulaire Angular.
- Rendu serveur Angular (`ng add @angular/ssr`) pour les pages publiques.
