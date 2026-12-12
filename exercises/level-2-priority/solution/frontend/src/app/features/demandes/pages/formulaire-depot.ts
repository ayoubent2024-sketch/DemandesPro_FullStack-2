// Module 2.3 — Signal Forms (stables depuis Angular 22).
// Le modèle de données est un signal ; le formulaire en dérive, avec ses règles de validation.
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { JsonPipe, TitleCasePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormField, email, form, maxLength, min, minLength, required, submit } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { PRIORITES, Priorite } from '../../../core/models/demande';
import { DemandeApi } from '../data-access/demande-api';

interface DepotDemande {
  titre: string;
  demandeur: string;
  email: string;
  montant: number;
  priorite: Priorite;
  description: string;
}

@Component({
  selector: 'app-formulaire-depot',
  imports: [FormField, RouterLink, JsonPipe, TitleCasePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './formulaire-depot.html',
  styleUrl: './formulaire.css',
})
export class FormulaireDepot {
  private readonly api = inject(DemandeApi);
  private readonly router = inject(Router);
  protected readonly erreurServeur = signal<string | null>(null);

  protected readonly priorites = PRIORITES;

  modele = signal<DepotDemande>({ titre: '', demandeur: '', email: '', montant: 0, priorite: 'normale', description: '' });

  depot = form(this.modele, (champ) => {
    required(champ.titre, { message: 'Le titre est obligatoire.' });
    minLength(champ.titre, 5, { message: 'Le titre doit compter au moins 5 caractères.' });
    required(champ.demandeur, { message: 'Le nom du demandeur est obligatoire.' });
    required(champ.email, { message: 'Le courriel est obligatoire.' });
    email(champ.email, { message: "Le courriel n'est pas valide." });
    min(champ.montant, 0, { message: 'Le montant ne peut pas être négatif.' });
    maxLength(champ.description, 500, { message: '500 caractères au maximum.' });
  });

  async deposer(evenement: Event): Promise<void> {
    evenement.preventDefault();
    this.erreurServeur.set(null);
    // submit() marque tous les champs comme touchés et n'appelle l'action que si le formulaire est valide.
    await submit(this.depot, async () => {
      try {
        const creee = await firstValueFrom(this.api.creer({ ...this.modele(), statut: 'soumise' }));
        await this.router.navigate(['/demandes', creee.id]);
      } catch {
        this.erreurServeur.set("L'enregistrement a échoué. Réessayez.");
      }
      return undefined;
    });
  }
}
