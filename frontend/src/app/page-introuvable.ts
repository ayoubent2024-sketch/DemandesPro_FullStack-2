import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-page-introuvable',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Page introuvable</h1>
    <p>Cette adresse n'existe pas. <a routerLink="/demandes">Retour aux demandes</a></p>
  `,
})
export class PageIntrouvable {}
