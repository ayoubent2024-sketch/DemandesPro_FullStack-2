import { Demande, compterParStatut, filtrer } from './demande';

const d = (statut: Demande['statut']): Demande => ({
  id: crypto.randomUUID(),
  titre: 'Test',
  demandeur: 'X',
  email: 'x@example.dz',
  statut,
  dateDepot: '2026-12-01',
});

describe('compterParStatut', () => {
  it('compte chaque statut, y compris ceux à zéro', () => {
    expect(compterParStatut([d('soumise'), d('soumise'), d('validee')])).toEqual({
      brouillon: 0,
      soumise: 2,
      validee: 1,
      rejetee: 0,
    });
  });
});

describe('filtrer', () => {
  it('garde les éléments qui respectent le prédicat', () => {
    expect(filtrer([1, 2, 3, 4], (n) => n % 2 === 0)).toEqual([2, 4]);
  });
});
