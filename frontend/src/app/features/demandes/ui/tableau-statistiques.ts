// Module 3.2 — Composant chargé en différé par @defer (voir liste-demandes.html).
// Un histogramme en CSS pur : aucune bibliothèque de graphiques à télécharger.
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Demande, STATUTS, compterParStatut } from '../../../core/models/demande';
import { LibelleStatutPipe } from '../../../shared/pipes/libelle-statut.pipe';

@Component({
  selector: 'app-tableau-statistiques',
  imports: [LibelleStatutPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="stats" aria-labelledby="titre-stats">
      <h2 id="titre-stats">Répartition par statut</h2>
      @for (s of statuts; track s) {
        <div class="ligne">
          <span class="libelle">{{ s | libelleStatut }}</span>
          <span class="barre" [style.inline-size.%]="pourcentage(s)"></span>
          <span class="valeur">{{ compte()[s] }}</span>
        </div>
      }
    </section>
  `,
  styles: `
    .stats { background: var(--surface); border: 1px solid var(--bordure); border-radius: 12px; padding: 16px 20px; }
    h2 { font-size: 1rem; margin: 0 0 12px; }
    .ligne { display: grid; grid-template-columns: 90px 1fr 40px; align-items: center; gap: 10px; margin-block: 6px; }
    .barre { block-size: 14px; border-radius: 7px; background: var(--accent); min-inline-size: 2px; }
    .valeur { text-align: end; font-variant-numeric: tabular-nums; }
  `,
})
export class TableauStatistiques {
  demandes = input.required<Demande[]>();
  protected readonly statuts = STATUTS;
  protected readonly compte = computed(() => compterParStatut(this.demandes()));
  private readonly max = computed(() => Math.max(1, ...Object.values(this.compte())));

  protected pourcentage(s: (typeof STATUTS)[number]): number {
    return (this.compte()[s] / this.max()) * 100;
  }
}
