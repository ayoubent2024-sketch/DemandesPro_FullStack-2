// Module 1.4 — Pipe personnalisé : transforme une valeur pour l'affichage.
import { Pipe, PipeTransform } from '@angular/core';
import { Statut } from '../../core/models/demande';

const LIBELLES: Record<Statut, string> = {
  brouillon: 'Brouillon',
  soumise: 'Soumise',
  validee: 'Validée',
  rejetee: 'Rejetée',
};

@Pipe({ name: 'libelleStatut' })
export class LibelleStatutPipe implements PipeTransform {
  transform(statut: Statut): string {
    return LIBELLES[statut] ?? statut;
  }
}
