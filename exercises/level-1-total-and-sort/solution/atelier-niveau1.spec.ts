// Exercice niveau 1 — tests de la solution : total et tri par montant.
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AtelierNiveau1 } from './atelier-niveau1';

describe('AtelierNiveau1 : total et tri', () => {
  function creer() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    return TestBed.createComponent(AtelierNiveau1).componentInstance;
  }

  it('additionne les montants visibles, un montant absent compte pour 0', () => {
    const atelier = creer();
    // données d'exemple : 45 000 + 120 000 + (aucun montant)
    expect(atelier.total()).toBe(165000);
  });

  it('le total suit le filtre', () => {
    const atelier = creer();
    atelier.filtre.set('validee');
    expect(atelier.total()).toBe(120000);
  });

  it('trie par montant décroissant sans modifier la liste d’origine', () => {
    const atelier = creer();
    const avant = atelier.visibles().map((d) => d.id);
    atelier.triMontant.set(true);
    expect(atelier.affichees().map((d) => d.montant ?? 0)).toEqual([120000, 45000, 0]);
    expect(atelier.visibles().map((d) => d.id)).toEqual(avant);
  });
});
