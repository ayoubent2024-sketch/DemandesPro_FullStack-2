// Module 2.5 — Projection de contenu : le parent insère son propre HTML dans la carte.
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-carte',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="carte">
      @if (titre()) { <h2>{{ titre() }}</h2> }
      <ng-content />
      <footer><ng-content select="[actions]" /></footer>
    </section>
  `,
  styles: `
    .carte { background: var(--surface); border: 1px solid var(--bordure); border-radius: 12px; padding: 20px; }
    h2 { margin: 0 0 12px; font-size: 1.15rem; }
    footer { display: flex; gap: 8px; justify-content: flex-end; margin-top: 12px; }
  `,
})
export class Carte {
  titre = input<string>();
}
