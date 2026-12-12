# Déploiement de DemandesPro sur un serveur Linux

Cible : un serveur Ubuntu/Debian, PostgreSQL, gunicorn derrière nginx, Angular servi en fichiers statiques.

Chaque étape indique si elle a été **exécutée** dans l'environnement de démonstration
ou seulement **décrite** (elle demande un vrai serveur, un nom de domaine ou systemd).

```
navigateur ──HTTPS──> nginx ──┬── /            fichiers Angular (dist/…/browser)
                              ├── /api/, /admin/, /static/ ──> gunicorn 127.0.0.1:8000 ──> PostgreSQL
```

## 1. Code et environnement Python — exécuté

```bash
git clone <dépôt> /srv/demandespro
python3 -m venv /srv/venv
/srv/venv/bin/pip install -r /srv/demandespro/backend/requirements.txt
```

## 2. Secrets — exécuté

Copier `deploy/env.prod.example` en `/srv/demandespro/.env.prod`, `chmod 600`, générer une vraie
`DJANGO_SECRET_KEY`. Avec `DJANGO_DEBUG=0`, `settings.py` refuse de démarrer si la clé de développement
est encore là.

## 3. PostgreSQL — exécuté

```bash
sudo -u postgres createuser -P demandespro
sudo -u postgres createdb -O demandespro demandespro
```

## 4. Django en mode production — exécuté

```bash
cd /srv/demandespro/backend
set -a; . /srv/demandespro/.env.prod; set +a
/srv/venv/bin/python manage.py migrate
/srv/venv/bin/python manage.py collectstatic --noinput
/srv/venv/bin/python manage.py check --deploy
```

- `seed_demo` refuse de tourner hors DEBUG. `--force` n'a été utilisé que pour tester ; en vrai,
  créer les comptes avec `createsuperuser` et l'admin Django.
- `check --deploy` en HTTP local : W004 (HSTS) et W008 (redirection HTTPS) restent, **voulu** tant
  qu'il n'y a pas de certificat. Avec `DJANGO_SECURE_SSL_REDIRECT=1` et `DJANGO_SECURE_HSTS_SECONDS=3600`,
  il ne reste que W021 (préchargement HSTS), qui est un choix à faire en connaissance de cause.

## 5. gunicorn — exécuté à la main, systemd décrit

Démonstration : `gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 3`.
Serveur réel : `deploy/systemd/demandespro.service`, puis
`systemctl enable --now demandespro`.

## 6. Angular — exécuté

```bash
cd /srv/demandespro/frontend
npm ci
npx ng build --configuration production   # ≈ 333 kB initial, 92 kB transférés
```

Les appels partent vers `/api/…` (même origine) : aucun CORS à configurer.

## 7. nginx — exécuté en HTTP, HTTPS décrit

- `deploy/nginx/demandespro-http.conf` : version testée.
- `deploy/nginx/demandespro-https.conf` : version serveur réel après `certbot --nginx -d <domaine>`.

Piège rencontré : la règle de cache `location ~* \.(js|css…)$` capturait `/static/admin/css/base.css`
et le cherchait dans le build Angular (404). Correction : `location ^~ /static/`, qui passe avant les regex.

## 8. Vérifications — exécutées

| Test | Résultat |
|---|---|
| `/` et lien direct `/demandes` | 200, index.html (le routeur Angular prend le relais) |
| `/api/demandes` sans jeton | 401 |
| Hôte non autorisé (`Host: evil.example`) | 400 |
| Connexion `valideur` + liste via nginx | 8 demandes |
| Navigateur : lien direct → connexion → retour → F5 | OK, 0 erreur console |

## 9. Sauvegarde — exécutée

`deploy/backup.sh` (pg_dump format custom, 14 jours conservés). Restauration testée dans une base
vide : mêmes comptes (8 demandes, 11 événements, 3 utilisateurs). Une sauvegarde jamais restaurée
n'est pas une sauvegarde.

## 10. Ce qui reste à faire sur le vrai serveur — décrit

1. DNS : enregistrement A du domaine vers l'IP du serveur.
2. Certificat : `certbot --nginx`, puis passer à la config HTTPS.
3. Activer `DJANGO_SECURE_SSL_REDIRECT=1` et `DJANGO_SECURE_HSTS_SECONDS` (commencer petit, 3600).
4. Pare-feu : n'ouvrir que 22, 80, 443 ; gunicorn et PostgreSQL restent sur 127.0.0.1.
5. Planifier `backup.sh` (cron) et copier les dumps **hors** du serveur.

Piège connu : avec `DEBUG=0`, les cookies de session et CSRF sont `Secure`. En HTTP simple, le
navigateur ne les garde pas, donc la connexion à `/admin/` échoue (erreur CSRF). L'API JWT n'est pas
touchée. C'est le comportement attendu : l'admin se teste une fois HTTPS en place.
