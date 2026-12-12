// Module 2.5 — model() : liaison bidirectionnelle [(valeur)] entre parent et enfant.
import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { STATUTS, Statut } from '../../core/models/demande';
import { LibelleStatutPipe } from '../pipes/libelle-statut.pipe';

export type FiltreValeur = Statut | 'toutes';

@Component({
  selector: 'app-filtre-statut',
  imports: [LibelleStatutPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="filtres" role="group" aria-label="Filtrer par statut">
      <button type="button" [class.actif]="valeur() === 'toutes'" (click)="valeur.set('toutes')">Toutes</button>
      @for (s of statuts; track s) {
        <button type="button" [class.actif]="valeur() === s" [attr.aria-pressed]="valeur() === s" (click)="valeur.set(s)">
          {{ s | libelleStatut }}
        </button>
      }
    </div>
  `,
  styles: `
    .filtres { display: flex; flex-wrap: wrap; gap: 6px; }
    button { border: 1px solid var(--bordure); background: var(--surface); border-radius: 999px; padding: 4px 12px; cursor: pointer; }
    .actif { background: var(--accent); color: #fff; border-color: var(--accent); }
  `,
})
export class FiltreStatut {
  valeur = model<FiltreValeur>('toutes');
  protected readonly statuts = STATUTS;
}
