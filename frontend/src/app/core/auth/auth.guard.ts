// Module 2.1 — Guards fonctionnels.
// Rappel (module 3.5) : un guard protège l'interface, pas les données.
// Le serveur doit toujours vérifier les droits.
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return auth.connecte()
    ? true
    : inject(Router).createUrlTree(['/connexion'], { queryParams: { retour: state.url } });
};

export const valideurGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.peutValider() ? true : inject(Router).createUrlTree(['/demandes']);
};
