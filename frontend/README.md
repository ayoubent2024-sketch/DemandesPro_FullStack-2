# DemandesPro — projet fil rouge du cours Angular (méthode ADDIE)

DemandesPro est un portail de dépôt et de suivi de demandes administratives.
Il rassemble **tous les exemples du cours** « Angular 22 : de débutant à expert »,
du niveau 1 (composants, signals) au niveau 3 (SignalStore, `@defer`, bilinguisme RTL, CI/CD).

Chaque fichier commence par un commentaire qui indique le module du cours qu'il illustre.

## Démarrage rapide

Ce dossier est le frontend du monorepo DemandesPro : l'API est dans `../backend` (Django REST Framework).
Le README à la racine du monorepo explique comment lancer les deux ensemble.

```bash
npm install
npm start            # http://localhost:4200, le proxy relaie /api vers Django sur le port 8000
```

L'atelier du niveau 1 (http://localhost:4200/atelier-niveau-1) fonctionne sans connexion ni API.

| Commande | Rôle |
| --- | --- |
| `npm start` | Application (`ng serve`, proxy `/api` → `localhost:8000`) |
| `npm test` | Tests unitaires Vitest en mode surveillance |
| `npm run test:ci` | Tests une fois, avec couverture |
| `npm run lint` | Analyse ESLint (angular-eslint) |
| `npx ng build` | Build de production dans `dist/` |

## Correspondance module → fichiers

### Niveau 1 — Débutant (DemandesPro v1)

| Module | Notion | Fichier(s) |
| --- | --- | --- |
| 1.1 | Point d'entrée, configuration | `src/main.ts`, `src/app/app.config.ts` |
| 1.2 | Types, unions, interfaces, génériques | `src/app/core/models/demande.ts` |
| 1.3 | Composant, `input()`, `output()` | `src/app/features/demandes/ui/carte-demande.ts` (+ `.html`, `.css`) |
| 1.4 | Control flow `@if` `@for` `@switch`, pipes | `shared/ui/badge-statut.ts`, `shared/pipes/libelle-statut.pipe.ts` |
| 1.5 | `signal`, `computed`, `update` | `src/app/features/atelier/atelier-niveau1.ts` |
| 1.6 | Service, `inject()`, `InjectionToken` | `features/demandes/data-access/demande.store.ts`, `core/api.ts` |

### Niveau 2 — Intermédiaire (DemandesPro v2)

| Module | Notion | Fichier(s) |
| --- | --- | --- |
| 2.1 | Routes, lazy loading, guards, paramètres en `input()` | `app.routes.ts`, `core/auth/auth.guard.ts`, `pages/detail-demande.ts`, `features/auth/connexion.ts` |
| 2.2 | `httpResource`, `HttpClient`, intercepteur, proxy | `pages/liste-demandes.ts`, `data-access/demande-api.ts`, `core/auth/auth.interceptor.ts`, `proxy.conf.json` |
| 2.3 | Signal Forms et Reactive Forms | `pages/formulaire-depot.ts` (+ `.html`), `pages/formulaire-depot-reactive.ts` |
| 2.4 | RxJS, `toSignal`, `toObservable`, `switchMap` | `pages/recherche-demandes.ts` |
| 2.5 | `model()`, projection de contenu | `shared/ui/filtre-statut.ts`, `shared/ui/carte.ts` |
| 2.6 | Tests Vitest, `TestBed`, `HttpTestingController` | tous les fichiers `*.spec.ts` |

### Niveau 3 — Avancé et expert (DemandesPro v3)

| Module | Notion | Fichier(s) |
| --- | --- | --- |
| 3.1 | `linkedSignal`, `effect` pour un effet de bord, `hasValue()` | `pages/liste-demandes.ts` |
| 3.2 | Zoneless, OnPush, `@defer` | `app.config.ts`, `pages/liste-demandes.html`, `ui/tableau-statistiques.ts` |
| 3.3 | SSR (exercice) | voir « Exercices » ci-dessous |
| 3.4 | Architecture par domaine, NgRx SignalStore | arborescence `core/ shared/ features/`, `data-access/demandes.signal-store.ts`, `pages/tableau-de-bord.ts` |
| 3.5 | CSRF Django, accessibilité, français-arabe RTL | `app.config.ts`, `core/i18n/langue.service.ts`, `styles.css` (propriétés logiques), `app.html` (lien d'évitement) |
| 3.6 | ESLint, `ErrorHandler`, Docker, CI | `eslint.config.js`, `core/erreurs/gestionnaire-erreurs.ts`, `Dockerfile`, `nginx.conf`, `.github/workflows/ci.yml` |

## Architecture

```text
src/app/
  core/                    chargé une fois : modèles, auth, i18n, erreurs, configuration API
  shared/                  réutilisable, sans logique métier : pipes, badge, carte, filtre
  features/
    atelier/               niveau 1, tout en mémoire
    auth/                  page de connexion
    demandes/
      data-access/         API REST, store à signals, NgRx SignalStore
      ui/                  composants de présentation (carte, statistiques)
      pages/               composants routés (liste, détail, formulaires, recherche, tableau de bord)
  app.routes.ts            table des routes
  app.config.ts            providers globaux
```

Règle de dépendance : `features` peut importer `core` et `shared` ; `shared` n'importe jamais `features`.

## Authentification

`core/auth/auth.service.ts` obtient un jeton JWT (`POST /api/auth/token`), lit le profil (`GET /api/auth/moi`) et garde la session.
`core/auth/auth.interceptor.ts` ajoute le jeton à chaque requête ; sur une réponse 401 il demande un nouveau jeton une seule fois, rejoue la requête, et renvoie vers la connexion si le rafraîchissement échoue.

## Exercices pour aller plus loin

- **3.3 SSR** : `ng add @angular/ssr`, puis un fichier `app.routes.server.ts` avec `RenderMode.Prerender` pour `/connexion` et `RenderMode.Client` pour `/demandes/**`.
- **3.5 i18n de production** : remplacer `LangueService` par `@angular/localize` (attributs `i18n`, `ng extract-i18n`, un build par langue).
- **2.6** : porter la couverture à 80 % (`npm run test:ci`) et ajouter un test de bout en bout avec Playwright.
- **3.4** : déplacer `features/demandes` dans une bibliothèque d'un monorepo Nx.

## Versions

Angular 22.3, TypeScript 6, Vitest, NgRx Signals 22.
