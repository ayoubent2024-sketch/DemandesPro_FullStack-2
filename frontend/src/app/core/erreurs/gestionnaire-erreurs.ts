// Module 3.6 — Observabilité : un ErrorHandler global.
// Remplacer console.error par l'envoi à un outil de suivi (Sentry ou équivalent).
import { ErrorHandler, Injectable } from '@angular/core';

@Injectable()
export class GestionnaireErreurs implements ErrorHandler {
  handleError(erreur: unknown): void {
    console.error('[DemandesPro] Erreur non gérée :', erreur);
  }
}
