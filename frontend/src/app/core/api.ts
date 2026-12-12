// Module 1.6 — InjectionToken : injecter une valeur de configuration plutôt qu'une classe.
import { InjectionToken } from '@angular/core';

/** URL de base de l'API REST. Surchargée dans les tests ou par environnement. */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => '/api',
});
