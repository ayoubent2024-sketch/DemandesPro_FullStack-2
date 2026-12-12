import { LibelleStatutPipe } from './libelle-statut.pipe';

describe('LibelleStatutPipe', () => {
  const pipe = new LibelleStatutPipe();

  it('traduit les statuts en libellés lisibles', () => {
    expect(pipe.transform('validee')).toBe('Validée');
    expect(pipe.transform('rejetee')).toBe('Rejetée');
  });
});
