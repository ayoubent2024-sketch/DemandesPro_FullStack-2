// Module 2.3 — Le même formulaire en Reactive Forms, l'API historique encore très présente
// dans les projets existants. À comparer avec formulaire-depot.ts (Signal Forms).
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { DemandeApi } from '../data-access/demande-api';

@Component({
  selector: 'app-formulaire-depot-reactive',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './formulaire.css',
  template: `
    <h1>Nouvelle demande (Reactive Forms)</h1>
    <form [formGroup]="depot" (ngSubmit)="deposer()" novalidate>
      <label>Titre <input formControlName="titre" /></label>
      @if (depot.controls.titre.touched && depot.controls.titre.errors; as err) {
        @if (err['required']) { <small class="erreur">Le titre est obligatoire.</small> }
        @if (err['minlength']) { <small class="erreur">Au moins 5 caractères.</small> }
      }
      <label>Demandeur <input formControlName="demandeur" /></label>
      <label>Courriel <input type="email" formControlName="email" /></label>
      @if (depot.controls.email.touched && depot.controls.email.invalid) {
        <small class="erreur">Courriel obligatoire et valide.</small>
      }
      <label>Montant (DZD) <input type="number" formControlName="montant" /></label>
      <label>Description <textarea rows="4" formControlName="description"></textarea></label>
      <div class="actions">
        <a class="bouton secondaire" routerLink="/demandes">Annuler</a>
        <button type="submit" class="bouton" [disabled]="enCours()">Déposer</button>
      </div>
    </form>
  `,
})
export class FormulaireDepotReactive {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly api = inject(DemandeApi);
  private readonly router = inject(Router);
  protected readonly enCours = signal(false);

  depot = this.fb.group({
    titre: ['', [Validators.required, Validators.minLength(5)]],
    demandeur: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    montant: [0, Validators.min(0)],
    description: ['', Validators.maxLength(500)],
  });

  async deposer(): Promise<void> {
    if (this.depot.invalid) {
      this.depot.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    try {
      const creee = await firstValueFrom(this.api.creer({ ...this.depot.getRawValue(), statut: 'soumise' }));
      await this.router.navigate(['/demandes', creee.id]);
    } finally {
      this.enCours.set(false);
    }
  }
}
