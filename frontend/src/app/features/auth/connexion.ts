// Module 2.1 — Page de connexion, branchée sur l'API Django (JWT).
// Le paramètre ?retour=… arrive en input() (withComponentInputBinding lie aussi les query params).
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormField, form, required } from '@angular/forms/signals';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-connexion',
  imports: [FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../demandes/pages/formulaire.css',
  template: `
    <h1>Connexion</h1>
    <p class="aide">Comptes de démonstration (créés par <code>python manage.py seed_demo</code>) : <code>agent</code>, <code>valideur</code> ou <code>admin</code>, mot de passe <code>demo</code>.</p>
    <form (submit)="connecter($event)" novalidate>
      <label>Identifiant <input autocomplete="username" [formField]="champs.nom" /></label>
      <label>Mot de passe <input type="password" autocomplete="current-password" [formField]="champs.motDePasse" /></label>
      @if (echec()) { <p class="erreur" role="alert">Identifiant ou mot de passe incorrect.</p> }
      <div class="actions"><button type="submit" class="bouton" [disabled]="champs().invalid() || enCours()">{{ enCours() ? 'Connexion…' : 'Se connecter' }}</button></div>
    </form>
  `,
})
export class Connexion {
  retour = input<string>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly echec = signal(false);
  protected readonly enCours = signal(false);

  private readonly identifiants = signal({ nom: '', motDePasse: '' });
  protected readonly champs = form(this.identifiants, (c) => {
    required(c.nom);
    required(c.motDePasse);
  });

  async connecter(evenement: Event): Promise<void> {
    evenement.preventDefault();
    const { nom, motDePasse } = this.identifiants();
    this.enCours.set(true);
    this.echec.set(false);
    const ok = await this.auth.connecter(nom, motDePasse);
    this.enCours.set(false);
    if (ok) {
      void this.router.navigateByUrl(this.retour() ?? '/demandes');
    } else {
      this.echec.set(true);
    }
  }
}
