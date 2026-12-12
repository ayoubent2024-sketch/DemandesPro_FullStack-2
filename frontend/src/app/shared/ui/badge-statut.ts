// Module 1.4 — @switch dans un template + pipe personnalisé.
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Statut } from '../../core/models/demande';
import { LibelleStatutPipe } from '../pipes/libelle-statut.pipe';

@Component({
  selector: 'app-badge-statut',
  imports: [LibelleStatutPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (statut()) {
      @case ('validee') { <span class="badge ok">{{ statut() | libelleStatut }}</span> }
      @case ('rejetee') { <span class="badge ko">{{ statut() | libelleStatut }}</span> }
      @default { <span class="badge encours">{{ statut() | libelleStatut }}</span> }
    }
  `,
  styles: `
    .badge { padding: 2px 10px; border-radius: 999px; font-size: .8rem; font-weight: 600; }
    .ok { background: #e3f4ea; color: #1b6b3a; }
    .ko { background: #fde4e7; color: #a1122a; }
    .encours { background: #eceaf7; color: #3b2f86; }
  `,
})
export class BadgeStatut {
  statut = input.required<Statut>();
}
