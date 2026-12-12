// Module 2.2 — HttpClient pour les écritures et les appels ponctuels.
// Les lectures réactives passent par httpResource (voir liste-demandes.ts).
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { API_URL } from '../../../core/api';
import { Demande, NouvelleDemande, Statut } from '../../../core/models/demande';

@Injectable({ providedIn: 'root' })
export class DemandeApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(API_URL)}/demandes`;

  liste(): Observable<Demande[]> {
    return this.http.get<Demande[]>(this.base);
  }

  /** Recherche côté serveur : SearchFilter de Django REST Framework sur le titre et le demandeur. */
  chercher(terme: string): Observable<Demande[]> {
    const t = terme.trim();
    return t ? this.http.get<Demande[]>(this.base, { params: { search: t } }) : of([]);
  }

  /** La date de dépôt et l'identifiant sont fixés par le serveur. */
  creer(d: NouvelleDemande): Observable<Demande> {
    return this.http.post<Demande>(this.base, d);
  }

  /** Le motif n'est envoyé que pour un rejet : le serveur l'exige alors (10 caractères minimum). */
  changerStatut(id: string, statut: Statut, motifRejet?: string): Observable<Demande> {
    return this.http.patch<Demande>(`${this.base}/${id}`, motifRejet ? { statut, motifRejet } : { statut });
  }
}
