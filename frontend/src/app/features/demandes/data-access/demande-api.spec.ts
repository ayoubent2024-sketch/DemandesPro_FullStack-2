// Module 2.6 — Tester les appels HTTP sans serveur : HttpTestingController.
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from '../../../core/auth/auth.interceptor';
import { AuthService } from '../../../core/auth/auth.service';
import { DemandeApi } from './demande-api';

describe('DemandeApi', () => {
  let api: DemandeApi;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    api = TestBed.inject(DemandeApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('change le statut avec un PATCH', async () => {
    const promesse = firstValueFrom(api.changerStatut('7', 'validee'));
    const req = http.expectOne('/api/demandes/7');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ statut: 'validee' });
    req.flush({ id: '7', statut: 'validee' });
    expect((await promesse).statut).toBe('validee');
  });

  it("ajoute l'en-tête Authorization quand l'utilisateur est connecté", () => {
    TestBed.inject(AuthService).ouvrirSession({ utilisateur: { nom: 'agent', role: 'agent' }, access: 'jeton-test', refresh: 'r' });
    api.liste().subscribe();
    const req = http.expectOne('/api/demandes');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jeton-test');
    req.flush([]);
  });

  it('délègue la recherche au serveur avec ?search=', async () => {
    const promesse = firstValueFrom(api.chercher(' bourse '));
    const req = http.expectOne((r) => r.url === '/api/demandes' && r.params.get('search') === 'bourse');
    req.flush([{ id: '1', titre: 'Bourse scolaire' }]);
    expect((await promesse).map((d) => d.id)).toEqual(['1']);
  });

  it("n'appelle pas le serveur pour une recherche vide", async () => {
    expect(await firstValueFrom(api.chercher('   '))).toEqual([]);
  });
});
