// Modules 2.1 et 2.2 — Le paramètre de route :id arrive directement en input()
// grâce à withComponentInputBinding() ; httpResource se relance si l'id change.
// Fonctionnalité « rejet motivé » : un valideur ne peut rejeter qu'avec un motif,
// et chaque décision apparaît dans l'historique de la demande.
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { CurrencyPipe, DatePipe, TitleCasePipe } from '@angular/common';
import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { FormField, form, maxLength, minLength, required } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../../../core/api';
import { AuthService } from '../../../core/auth/auth.service';
import { Demande, Evenement } from '../../../core/models/demande';
import { BadgeStatut } from '../../../shared/ui/badge-statut';
import { Carte } from '../../../shared/ui/carte';
import { DemandeApi } from '../data-access/demande-api';

const LIBELLES: Record<Evenement['action'], string> = { depot: 'Déposée', validation: 'Validée', rejet: 'Rejetée' };

@Component({
  selector: 'app-detail-demande',
  imports: [Carte, BadgeStatut, DatePipe, CurrencyPipe, TitleCasePipe, RouterLink, FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './detail-demande.html',
  styleUrl: './detail-demande.css',
})
export class DetailDemande {
  id = input.required<string>();

  protected readonly auth = inject(AuthService);
  private readonly api = inject(DemandeApi);
  private readonly base = inject(API_URL);
  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly libelles = LIBELLES;

  demande = httpResource<Demande>(() => `${this.base}/demandes/${this.id()}`);
  historique = httpResource<Evenement[]>(() => `${this.base}/demandes/${this.id()}/historique`, { defaultValue: [] });

  // Formulaire de rejet : affiché seulement quand le valideur clique sur « Rejeter ».
  protected readonly rejetOuvert = signal(false);
  private readonly saisie = signal({ motif: '' });
  protected readonly rejet = form(this.saisie, (c) => {
    required(c.motif, { message: 'Le motif est obligatoire.' });
    minLength(c.motif, 10, { message: 'Au moins 10 caractères : le demandeur doit comprendre pourquoi.' });
    maxLength(c.motif, 500, { message: '500 caractères au maximum.' });
  });

  async valider(id: string): Promise<void> {
    await this.decider(() => firstValueFrom(this.api.changerStatut(id, 'validee')));
  }

  async confirmerRejet(evenement: Event, id: string): Promise<void> {
    evenement.preventDefault();
    if (this.rejet().invalid()) {
      this.rejet().markAsTouched();
      return;
    }
    const ok = await this.decider(() => firstValueFrom(this.api.changerStatut(id, 'rejetee', this.saisie().motif.trim())));
    if (ok) {
      this.rejetOuvert.set(false);
      this.saisie.set({ motif: '' });
    }
  }

  private async decider(appel: () => Promise<unknown>): Promise<boolean> {
    this.enCours.set(true);
    this.erreur.set(null);
    try {
      await appel();
      this.demande.reload();
      this.historique.reload();
      return true;
    } catch (e) {
      // Le serveur reste juge : on affiche son message s'il refuse.
      const detail = e instanceof HttpErrorResponse ? (e.error?.motifRejet?.[0] ?? e.error?.statut?.[0]) : null;
      this.erreur.set(detail ?? 'La décision n’a pas pu être enregistrée.');
      return false;
    } finally {
      this.enCours.set(false);
    }
  }
}
