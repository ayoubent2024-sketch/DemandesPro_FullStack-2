// NIVEAU 1 — DemandesPro v1, tout en mémoire (aucune API nécessaire).
// Rassemble les modules 1.3 à 1.6 : composants, liaison de données, control flow,
// signals, computed, services. C'est le livrable attendu à la fin du niveau 1.
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { Demande, Statut } from '../../core/models/demande';
import { FiltreStatut, FiltreValeur } from '../../shared/ui/filtre-statut';
import { CarteDemande } from '../demandes/ui/carte-demande';
import { DemandeStore } from '../demandes/data-access/demande.store';
import { LibelleStatutPipe } from '../../shared/pipes/libelle-statut.pipe';

const EXEMPLES: Demande[] = [
  { id: 'a1', titre: 'Aide au logement', demandeur: 'Amina B.', email: 'amina@example.dz', statut: 'soumise', dateDepot: '2026-11-02', montant: 45000 },
  { id: 'a2', titre: 'Prêt social', demandeur: 'Karim M.', email: 'karim@example.dz', statut: 'validee', dateDepot: '2026-10-21', montant: 120000 },
  { id: 'a3', titre: 'Colonie de vacances', demandeur: 'Sara L.', email: 'sara@example.dz', statut: 'brouillon', dateDepot: '2026-11-15' },
];

@Component({
  selector: 'app-atelier-niveau1',
  imports: [CarteDemande, FiltreStatut, LibelleStatutPipe, CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Atelier niveau 1 : DemandesPro v1</h1>
    <p class="aide">Données en mémoire, gérées par <code>DemandeStore</code> (un service à signals).</p>

    <form class="ajout" (submit)="$event.preventDefault(); ajouter(titre.value, statut.value); titre.value = ''">
      <input #titre placeholder="Titre de la demande" aria-label="Titre de la demande" required />
      <select #statut aria-label="Statut">
        @for (s of statuts; track s) { <option [value]="s">{{ s | libelleStatut }}</option> }
      </select>
      <button type="submit" class="bouton">Ajouter</button>
    </form>

    <div class="outils">
      <app-filtre-statut [(valeur)]="filtre" />
      <!-- Exercice : bouton de tri par montant -->
      <button type="button" class="bouton secondaire" [attr.aria-pressed]="triMontant()" (click)="triMontant.update(v => !v)">
        @if (triMontant()) { Ordre d'origine } @else { Trier par montant }
      </button>
    </div>

    <!-- Exercice 1.5 : compteur « x demandes sur y » -->
    <p class="compteur">{{ visibles().length }} demande(s) sur {{ store.total() }} · {{ store.nbSoumises() }} soumise(s)
      · total {{ total() | currency: 'DZD' : 'code' : '1.0-0' }}</p>

    @if (store.total() === 0) {
      <p class="etat">Aucune demande.</p>
    } @else {
      <div class="liste">
        @for (d of affichees(); track d.id) {
          <app-carte-demande [demande]="d" [supprimable]="true" (supprimer)="store.supprimer($event)" />
        } @empty {
          <p class="etat">Aucune demande pour ce filtre.</p>
        }
      </div>
    }
  `,
  styles: `
    .ajout { display: flex; flex-wrap: wrap; gap: 8px; margin-block: 12px 16px; }
    .ajout input { flex: 1 1 240px; font: inherit; padding: 8px 10px; border: 1px solid var(--bordure); border-radius: 8px; }
    .ajout select { font: inherit; padding: 8px; border: 1px solid var(--bordure); border-radius: 8px; }
    .liste { display: grid; gap: 10px; }
    .compteur { color: var(--texte-doux); }
    .outils { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; }
  `,
})
export class AtelierNiveau1 {
  protected readonly store = inject(DemandeStore);
  protected readonly statuts: Statut[] = ['brouillon', 'soumise', 'validee', 'rejetee'];
  filtre = signal<FiltreValeur>('toutes');

  // computed : valeur dérivée, recalculée automatiquement quand filtre ou demandes changent
  visibles = computed(() => {
    const f = this.filtre();
    const liste = this.store.demandes();
    return f === 'toutes' ? liste : liste.filter((d) => d.statut === f);
  });

  // Exercice : montant total des demandes visibles (un montant absent compte pour 0)
  total = computed(() => this.visibles().reduce((somme, d) => somme + (d.montant ?? 0), 0));

  // Exercice : tri optionnel par montant décroissant
  triMontant = signal(false);
  affichees = computed(() =>
    this.triMontant()
      ? [...this.visibles()].sort((a, b) => (b.montant ?? 0) - (a.montant ?? 0)) // copie : sort() modifie le tableau
      : this.visibles(),
  );

  constructor() {
    if (this.store.total() === 0) {
      this.store.remplacerTout(EXEMPLES);
    }
  }

  ajouter(titre: string, statut: string): void {
    if (!titre.trim()) return;
    this.store.ajouter({
      id: crypto.randomUUID(),
      titre: titre.trim(),
      demandeur: 'Moi',
      email: 'moi@example.dz',
      statut: statut as Statut,
      dateDepot: new Date().toISOString().slice(0, 10),
    });
  }
}
