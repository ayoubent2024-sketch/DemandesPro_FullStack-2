// Module 2.2 — Intercepteur fonctionnel :
//  1. ajoute le jeton JWT à chaque requête ;
//  2. sur une réponse 401 (jeton expiré), demande un nouveau jeton une seule fois puis rejoue la requête ;
//  3. si le rafraîchissement échoue, ferme la session et renvoie vers la connexion.
import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

const avecJeton = (req: HttpRequest<unknown>, token: string | null) =>
  token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  // Les appels d'authentification gèrent eux-mêmes leurs en-têtes et ne doivent jamais boucler.
  if (req.url.includes('/auth/token') || req.headers.has('Authorization')) {
    return next(req);
  }
  const auth = inject(AuthService);

  return next(avecJeton(req, auth.token())).pipe(
    catchError((erreur: unknown) => {
      if (erreur instanceof HttpErrorResponse && erreur.status === 401 && auth.peutRafraichir()) {
        return auth.rafraichir().pipe(
          switchMap((nouveau) => next(avecJeton(req, nouveau))),
          catchError((e: unknown) => {
            auth.expirer();
            return throwError(() => e);
          }),
        );
      }
      return throwError(() => erreur);
    }),
  );
};
