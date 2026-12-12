// Modules 1.5 et 1.6 — Un store « maison » : un service qui expose des signals.
// Utilisé par l'atelier du niveau 1 (données en mémoire, sans API).
import { Injectable, computed, signal } from '@angular/core';
import { Demande, compterParStatut } from '../../../core/models/demande';

@Injectable({ providedIn: 'root' })
export class DemandeStore {
  private readonly _demandes = signal<Demande[]>([]);

  /** Lecture seule pour les composants : seules les méthodes du store modifient l'état. */
  readonly demandes = this._demandes.asReadonly();
  readonly total = computed(() => this._demandes().length);
  readonly nbSoumises = computed(() => this._demandes().filter((d) => d.statut === 'soumise').length);
  readonly parStatut = computed(() => compterParStatut(this._demandes()));

  ajouter(d: Demande): void {
    // Jamais de push : un signal a besoin d'une nouvelle référence pour notifier.
    this._demandes.update((liste) => [...liste, d]);
  }

  supprimer(id: string): void {
    this._demandes.update((liste) => liste.filter((d) => d.id !== id));
  }

  remplacerTout(liste: Demande[]): void {
    this._demandes.set(liste);
  }
}
