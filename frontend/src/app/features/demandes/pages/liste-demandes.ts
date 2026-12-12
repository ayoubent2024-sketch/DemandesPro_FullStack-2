// Modules 2.2, 3.1 et 3.2 — Liste des demandes :
//  - httpResource : lecture réactive qui se relance quand le filtre change ;
//  - linkedSignal : la page revient à 1 quand le filtre change ;
//  - effect : sauvegarde du filtre dans localStorage (effet de bord légitime) ;
//  - @defer : le tableau de statistiques n'est chargé qu'à l'affichage.
import { ChangeDetectionStrategy, Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { API_URL } from '../../../core/api';
import { Demande } from '../../../core/models/demande';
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

  demandes = httpResource<Demande[]>(
    () => {
      const f = this.filtre();
      const params: Record<string, string> = f === 'toutes' ? {} : { statut: f };
      return { url: `${this.api}/demandes`, params };
    },
    { defaultValue: [] },
  );

  /** Lire value() d'une ressource en erreur lève une exception : on passe par hasValue(). */
  private readonly liste = computed(() => (this.demandes.hasValue() ? this.demandes.value() : []));

  page = linkedSignal({ source: this.filtre, computation: () => 1 });
  nbPages = computed(() => Math.max(1, Math.ceil(this.liste().length / this.parPage)));
  pageCourante = computed(() => {
    const debut = (this.page() - 1) * this.parPage;
    return this.liste().slice(debut, debut + this.parPage);
  });
  total = computed(() => this.liste().length);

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
