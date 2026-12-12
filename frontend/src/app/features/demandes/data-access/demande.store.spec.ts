// Module 2.6 — Tester un service à signals : aucun asynchrone, les computed se lisent directement.
import { TestBed } from '@angular/core/testing';
import { Demande } from '../../../core/models/demande';
import { DemandeStore } from './demande.store';

const demo: Demande = {
  id: '1',
  titre: 'Aide',
  demandeur: 'Amina',
  email: 'amina@example.dz',
  statut: 'soumise',
  dateDepot: '2026-12-01',
};

describe('DemandeStore', () => {
  let store: DemandeStore;

  beforeEach(() => {
    store = TestBed.inject(DemandeStore);
  });

  it('démarre vide', () => {
    expect(store.total()).toBe(0);
  });

  it('ajoute une demande et met à jour les valeurs dérivées', () => {
    store.ajouter(demo);
    expect(store.total()).toBe(1);
    expect(store.nbSoumises()).toBe(1);
    expect(store.parStatut().soumise).toBe(1);
  });

  it('supprime une demande par son id', () => {
    store.ajouter(demo);
    store.supprimer('1');
    expect(store.demandes()).toEqual([]);
  });

  it('ne modifie pas le tableau précédent (immutabilité)', () => {
    const avant = store.demandes();
    store.ajouter(demo);
    expect(store.demandes()).not.toBe(avant);
    expect(avant.length).toBe(0);
  });
});
