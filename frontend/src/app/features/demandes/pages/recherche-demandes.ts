// Module 2.4 — RxJS pour les événements dans le temps, signals pour l'état.
// toObservable() transforme le signal en flux ; toSignal() ramène le résultat en signal.
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap, tap } from 'rxjs';
import { Demande } from '../../../core/models/demande';
import { DemandeApi } from '../data-access/demande-api';
import { CarteDemande } from '../ui/carte-demande';

@Component({
  selector: 'app-recherche-demandes',
  imports: [CarteDemande],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Recherche</h1>
    <label class="recherche">
      Titre ou demandeur
      <input type="search" [value]="terme()" (input)="terme.set($any($event.target).value)" placeholder="ex. bourse, Benali…" />
    </label>

    @if (enCours()) { <p class="etat" aria-live="polite">Recherche…</p> }

    <div class="liste">
      @for (d of resultats(); track d.id) {
        <app-carte-demande [demande]="d" [lien]="true" />
      } @empty {
        @if (terme().trim() && !enCours()) { <p class="etat">Aucun résultat.</p> }
      }
    </div>
  `,
  styles: `
    .recherche { display: grid; gap: 4px; max-inline-size: 420px; font-weight: 600; }
    input { font: inherit; padding: 8px 10px; border: 1px solid var(--bordure); border-radius: 8px; }
    .liste { display: grid; gap: 10px; margin-block-start: 16px; }
  `,
})
export class RechercheDemandes {
  private readonly api = inject(DemandeApi);
  terme = signal('');
  enCours = signal(false);

  resultats = toSignal(
    toObservable(this.terme).pipe(
      debounceTime(300), // attend 300 ms après la dernière frappe
      distinctUntilChanged(),
      tap(() => this.enCours.set(true)),
      switchMap((t) =>
        // switchMap annule la requête précédente si une nouvelle frappe arrive
        this.api.chercher(t).pipe(catchError(() => of<Demande[]>([]))),
      ),
      tap(() => this.enCours.set(false)),
    ),
    { initialValue: [] as Demande[] },
  );
}
