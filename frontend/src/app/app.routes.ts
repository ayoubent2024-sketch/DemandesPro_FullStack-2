// Module 2.1 — Table des routes : lazy loading (loadComponent), routes enfants, guards.
import { Routes } from '@angular/router';
import { authGuard, valideurGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'demandes', pathMatch: 'full' },
  {
    path: 'connexion',
    title: 'Connexion — DemandesPro',
    loadComponent: () => import('./features/auth/connexion').then((m) => m.Connexion),
  },
  {
    path: 'atelier-niveau-1',
    title: 'Atelier niveau 1 — DemandesPro',
    loadComponent: () => import('./features/atelier/atelier-niveau1').then((m) => m.AtelierNiveau1),
  },
  {
    path: 'demandes',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        title: 'Demandes — DemandesPro',
        loadComponent: () => import('./features/demandes/pages/liste-demandes').then((m) => m.ListeDemandes),
      },
      {
        path: 'nouvelle',
        title: 'Nouvelle demande — DemandesPro',
        loadComponent: () => import('./features/demandes/pages/formulaire-depot').then((m) => m.FormulaireDepot),
      },
      {
        path: 'nouvelle-reactive',
        title: 'Nouvelle demande (Reactive Forms) — DemandesPro',
        loadComponent: () =>
          import('./features/demandes/pages/formulaire-depot-reactive').then((m) => m.FormulaireDepotReactive),
      },
      {
        path: 'recherche',
        title: 'Recherche — DemandesPro',
        loadComponent: () => import('./features/demandes/pages/recherche-demandes').then((m) => m.RechercheDemandes),
      },
      {
        path: ':id',
        title: 'Détail — DemandesPro',
        loadComponent: () => import('./features/demandes/pages/detail-demande').then((m) => m.DetailDemande),
      },
    ],
  },
  {
    path: 'tableau-de-bord',
    title: 'Tableau de bord — DemandesPro',
    canActivate: [authGuard, valideurGuard],
    loadComponent: () => import('./features/demandes/pages/tableau-de-bord').then((m) => m.TableauDeBord),
  },
  {
    path: '**',
    title: 'Page introuvable — DemandesPro',
    loadComponent: () => import('./page-introuvable').then((m) => m.PageIntrouvable),
  },
];
