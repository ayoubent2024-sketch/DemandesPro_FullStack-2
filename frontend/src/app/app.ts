// Composant racine : en-tête, navigation, bascule de langue, zone d'affichage des routes.
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth/auth.service';
import { LangueService } from './core/i18n/langue.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly i18n = inject(LangueService);
  private readonly router = inject(Router);

  deconnecter(): void {
    this.auth.deconnecter();
    void this.router.navigate(['/connexion']);
  }
}
