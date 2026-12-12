// Module 1.3 — Composant de présentation : input() en entrée, output() en sortie.
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Demande } from '../../../core/models/demande';
import { BadgeStatut } from '../../../shared/ui/badge-statut';

@Component({
  selector: 'app-carte-demande',
  imports: [BadgeStatut, DatePipe, CurrencyPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './carte-demande.html',
  styleUrl: './carte-demande.css',
})
export class CarteDemande {
  demande = input.required<Demande>(); // donnée reçue du parent
  lien = input(false); // affiche un lien vers le détail
  supprimable = input(false);
  supprimer = output<string>(); // événement envoyé au parent
}
