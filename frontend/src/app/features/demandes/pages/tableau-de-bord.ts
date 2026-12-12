// Module 3.4 — Page réservée aux valideurs, branchée sur le NgRx SignalStore.
import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DemandesSignalStore } from '../data-access/demandes.signal-store';
import { TableauStatistiques } from '../ui/tableau-statistiques';

@Component({
  selector: 'app-tableau-de-bord',
  imports: [TableauStatistiques, CurrencyPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Tableau de bord</h1>

    @if (store.chargement()) {
      <p class="etat">Chargement…</p>
    } @else if (store.erreur(); as erreur) {
      <p class="etat erreur" role="alert">{{ erreur }}</p>
    } @else {
      <div class="chiffres">
        <div><strong>{{ store.total() }}</strong><span>demandes</span></div>
        <div><strong>{{ store.parStatut().soumise }}</strong><span>à traiter</span></div>
        <div><strong>{{ store.montantValide() | currency: 'DZD' : 'code' : '1.0-0' }}</strong><span>montant validé</span></div>
      </div>

      <h2>À traiter</h2>
      <table>
        <thead><tr><th>Titre</th><th>Demandeur</th><th>Action</th></tr></thead>
        <tbody>
          @for (d of aTraiter(); track d.id) {
            <tr>
              <td><a [routerLink]="['/demandes', d.id]">{{ d.titre }}</a></td>
              <td>{{ d.demandeur }}</td>
              <td class="actions">
                <!-- Un rejet exige un motif : il se saisit sur la page de détail -->
                <a class="bouton secondaire" [routerLink]="['/demandes', d.id]">Rejeter…</a>
                <button type="button" class="bouton" (click)="store.changerStatut(d.id, 'validee')">Valider</button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="3">Rien à traiter.</td></tr>
          }
        </tbody>
      </table>

      @defer (on viewport) {
        <app-tableau-statistiques [demandes]="store.demandes()" />
      } @placeholder {
        <div class="squelette"></div>
      }
    }
  `,
  styles: `
    .chiffres { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }
    .chiffres div { background: var(--surface); border: 1px solid var(--bordure); border-radius: 12px; padding: 14px 18px; display: grid; }
    .chiffres strong { font-size: 1.6rem; color: var(--accent); }
    .chiffres span { color: var(--texte-doux); }
    table { inline-size: 100%; border-collapse: collapse; margin-block: 8px 24px; background: var(--surface); }
    th, td { text-align: start; padding: 8px 10px; border-block-end: 1px solid var(--bordure); }
    .actions { display: flex; gap: 6px; }
    .squelette { block-size: 180px; border-radius: 12px; background: var(--surface-2); }
  `,
})
export class TableauDeBord implements OnInit {
  protected readonly store = inject(DemandesSignalStore);
  protected readonly aTraiter = computed(() => this.store.demandes().filter((d) => d.statut === 'soumise'));

  ngOnInit(): void {
    void this.store.charger();
  }
}
