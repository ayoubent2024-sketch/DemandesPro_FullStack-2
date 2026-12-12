// Modules 2.2, 3.1 et 3.2 — Liste des demandes :
//  - httpResource : lecture réactive qui se relance quand le filtre ou la page change ;
//  - pagination serveur : on ne charge qu'une page (?page=&page_size=) ;
//  - linkedSignal : la page revient à 1 quand le filtre change ;
//  - effect : sauvegarde du filtre dans localStorage (effet de bord légitime) ;
//  - @defer : le tableau de statistiques n'est chargé qu'à l'affichage.
import { ChangeDetectionStrategy, Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { API_URL } from '../../../core/api';
import { Demande, Page, Statut } from '../../../core/models/demande';
import { FiltreStatut, FiltreValeur } from '../../../shared/ui/filtre-statut';
import { CarteDemande } from '../ui/carte-demande';
import { TableauStatistiques } from '../ui/tableau-statistiques';

const CLE_FILTRE = 'demandespro.filtre';

@Component({
  selector: 'app-liste-demandes',
  imports: [CarteDemande, FiltreStatut, TableauStatistiques, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './liste-demandes.html',
  styleUrl: './liste-demandes.css',
})
export class ListeDemandes {
  private readonly api = inject(API_URL);
  readonly parPage = 5;

  filtre = signal<FiltreValeur>(lireFiltre());

  // Déclarée avant la ressource qui la lit : la page revient à 1 quand le filtre change.
  page = linkedSignal({ source: this.filtre, computation: () => 1 });

  demandes = httpResource<Page<Demande>>(() => {
    const f = this.filtre();
    const params: Record<string, string | number> = { page: this.page(), page_size: this.parPage };
    if (f !== 'toutes') params['statut'] = f;
    return { url: `${this.api}/demandes`, params };
  });

  /** Lire value() d'une ressource en erreur lève une exception : on passe par hasValue(). */
  private readonly resultat = computed(() => (this.demandes.hasValue() ? this.demandes.value() : undefined));

  pageCourante = computed(() => this.resultat()?.results ?? []);
  total = computed(() => this.resultat()?.count ?? 0);
  nbPages = computed(() => Math.max(1, Math.ceil(this.total() / this.parPage)));

  /** Répartition calculée par la base de données, pas en téléchargeant toutes les demandes. */
  stats = httpResource<Record<Statut, number>>(() => `${this.api}/demandes/stats`);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(CLE_FILTRE, this.filtre());
      } catch {
        /* stockage indisponible */
      }
    });
  }

  precedente(): void {
    this.page.update((p) => Math.max(1, p - 1));
  }

  suivante(): void {
    this.page.update((p) => Math.min(this.nbPages(), p + 1));
  }
}

function lireFiltre(): FiltreValeur {
  try {
    return (localStorage.getItem(CLE_FILTRE) as FiltreValeur | null) ?? 'toutes';
  } catch {
    return 'toutes';
  }
}
