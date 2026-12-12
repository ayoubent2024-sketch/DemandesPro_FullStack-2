// Module 1.1 — Configuration globale de l'application.
// Angular 22 : pas de zone.js, la détection des changements est zoneless par défaut.
import {
  ApplicationConfig,
  ErrorHandler,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withFetch, withInterceptors, withXsrfConfiguration } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { GestionnaireErreurs } from './core/erreurs/gestionnaire-erreurs';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(
      withFetch(),
      withInterceptors([authInterceptor]),
      // Module 3.5 : protection CSRF compatible avec Django (cookie csrftoken, en-tête X-CSRFToken)
      withXsrfConfiguration({ cookieName: 'csrftoken', headerName: 'X-CSRFToken' }),
    ),
    { provide: ErrorHandler, useClass: GestionnaireErreurs },
    { provide: LOCALE_ID, useValue: 'fr' },
  ],
};
