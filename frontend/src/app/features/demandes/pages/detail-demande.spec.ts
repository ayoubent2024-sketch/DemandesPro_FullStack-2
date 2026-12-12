// Fonctionnalité « rejet motivé » : le formulaire bloque un motif trop court, puis envoie motif et statut.
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { DetailDemande } from './detail-demande';

describe('DetailDemande : rejet motivé', () => {
  let http: HttpTestingController;
  const demande = { id: '7', titre: 'Bourse scolaire', demandeur: 'Yacine', email: 'y@example.dz', statut: 'soumise', dateDepot: '2026-12-01' };

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).ouvrirSession({ utilisateur: { nom: 'valideur', role: 'valideur' }, access: 'a', refresh: 'r' });
  });

  async function ouvrir() {
    const fixture = TestBed.createComponent(DetailDemande);
    fixture.componentRef.setInput('id', '7');
    TestBed.tick();
    http.expectOne('/api/demandes/7').flush(demande);
    http.expectOne('/api/demandes/7/historique').flush([{ action: 'depot', auteur: 'agent', commentaire: '', date: '2026-12-01T09:00:00Z' }]);
    await fixture.whenStable();
    return fixture;
  }

  const bouton = (el: HTMLElement, texte: string) =>
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes(texte)) as HTMLButtonElement;

  it('affiche l’historique', async () => {
    const fixture = await ouvrir();
    expect(fixture.nativeElement.querySelector('.historique').textContent).toContain('Déposée');
  });

  it('refuse un motif trop court sans appeler le serveur', async () => {
    const fixture = await ouvrir();
    const el: HTMLElement = fixture.nativeElement;
    bouton(el, 'Rejeter').click();
    await fixture.whenStable();
    const zone = el.querySelector('textarea') as HTMLTextAreaElement;
    zone.value = 'non';
    zone.dispatchEvent(new Event('input'));
    bouton(el, 'Confirmer le rejet').click();
    await fixture.whenStable();
    expect(el.textContent).toContain('Au moins 10 caractères');
    http.expectNone((r) => r.method === 'PATCH');
  });

  it('envoie le statut et le motif', async () => {
    const fixture = await ouvrir();
    const el: HTMLElement = fixture.nativeElement;
    bouton(el, 'Rejeter').click();
    await fixture.whenStable();
    const zone = el.querySelector('textarea') as HTMLTextAreaElement;
    zone.value = 'Justificatif de domicile manquant.';
    zone.dispatchEvent(new Event('input'));
    bouton(el, 'Confirmer le rejet').click();
    const req = http.expectOne((r) => r.method === 'PATCH');
    expect(req.request.body).toEqual({ statut: 'rejetee', motifRejet: 'Justificatif de domicile manquant.' });
    req.flush({ ...demande, statut: 'rejetee', motifRejet: 'Justificatif de domicile manquant.' });
  });
});
