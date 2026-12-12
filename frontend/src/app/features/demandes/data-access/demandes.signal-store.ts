// Module 3.4 — NgRx SignalStore : état partagé structuré (state, computed, methods).
import { computed, inject } from '@angular/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { Demande, Statut, compterParStatut } from '../../../core/models/demande';
import { DemandeApi } from './demande-api';

interface EtatDemandes {
  demandes: Demande[];
  chargement: boolean;
  erreur: string | null;
}

const etatInitial: EtatDemandes = { demandes: [], chargement: false, erreur: null };

export const DemandesSignalStore = signalStore(
  { providedIn: 'root' },
  withState(etatInitial),
  withComputed(({ demandes }) => ({
    total: computed(() => demandes().length),
    parStatut: computed(() => compterParStatut(demandes())),
    montantValide: computed(() =>
      demandes()
        .filter((d) => d.statut === 'validee')
        .reduce((somme, d) => somme + (d.montant ?? 0), 0),
    ),
  })),
  withMethods((store, api = inject(DemandeApi)) => ({
    async charger(): Promise<void> {
      patchState(store, { chargement: true, erreur: null });
      try {
        const demandes = await firstValueFrom(api.liste());
        patchState(store, { demandes, chargement: false });
      } catch {
        patchState(store, { chargement: false, erreur: 'Impossible de charger les demandes.' });
      }
    },
    /** Validation depuis le tableau de bord. Un rejet passe par la page de détail (motif obligatoire). */
    async changerStatut(id: string, statut: Statut): Promise<void> {
      const maj = await firstValueFrom(api.changerStatut(id, statut));
      patchState(store, { demandes: store.demandes().map((d) => (d.id === id ? maj : d)) });
    },
  })),
);
