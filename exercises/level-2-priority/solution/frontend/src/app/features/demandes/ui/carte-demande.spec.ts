// Module 2.6 — Tester un composant : fournir ses inputs, lire le DOM, écouter ses outputs.
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Demande } from '../../../core/models/demande';
import { CarteDemande } from './carte-demande';

const demo: Demande = {
  id: '42',
  titre: 'Bourse scolaire',
  demandeur: 'Yacine',
  email: 'yacine@example.dz',
  statut: 'validee',
  dateDepot: '2026-11-20',
};

describe('CarteDemande', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('affiche le titre et le libellé du statut', async () => {
    const fixture = TestBed.createComponent(CarteDemande);
    fixture.componentRef.setInput('demande', demo);
    await fixture.whenStable();

    const texte: string = fixture.nativeElement.textContent;
    expect(texte).toContain('Bourse scolaire');
    expect(texte).toContain('Validée');
  });

  it('signale une priorité haute, et seulement celle-là', async () => {
    const fixture = TestBed.createComponent(CarteDemande);
    fixture.componentRef.setInput('demande', { ...demo, priorite: 'haute' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.priorite-haute')?.textContent).toContain('Priorité haute');

    fixture.componentRef.setInput('demande', { ...demo, priorite: 'normale' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.priorite-haute')).toBeNull();
  });

  it("émet l'id quand on clique sur Supprimer", async () => {
    const fixture = TestBed.createComponent(CarteDemande);
    fixture.componentRef.setInput('demande', demo);
    fixture.componentRef.setInput('supprimable', true);
    await fixture.whenStable();

    const recu: string[] = [];
    fixture.componentInstance.supprimer.subscribe((id) => recu.push(id));
    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();

    expect(recu).toEqual(['42']);
  });
});
