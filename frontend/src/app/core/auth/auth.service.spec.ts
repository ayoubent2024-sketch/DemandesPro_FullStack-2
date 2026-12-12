// Module 2.6 — Connexion JWT et rafraîchissement automatique du jeton.
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('obtient les jetons puis le profil, et ouvre la session', async () => {
    const promesse = auth.connecter('valideur', 'demo');

    const jeton = http.expectOne('/api/auth/token');
    expect(jeton.request.body).toEqual({ username: 'valideur', password: 'demo' });
    jeton.flush({ access: 'A1', refresh: 'R1' });
    await Promise.resolve();

    const moi = http.expectOne('/api/auth/moi');
    expect(moi.request.headers.get('Authorization')).toBe('Bearer A1');
    moi.flush({ nom: 'valideur', role: 'valideur' });

    expect(await promesse).toBe(true);
    expect(auth.connecte()).toBe(true);
    expect(auth.peutValider()).toBe(true);
  });

  it('refuse un mauvais mot de passe', async () => {
    const promesse = auth.connecter('agent', 'faux');
    http.expectOne('/api/auth/token').flush({ detail: 'No active account' }, { status: 401, statusText: 'Unauthorized' });
    expect(await promesse).toBe(false);
    expect(auth.connecte()).toBe(false);
  });

  it('rafraîchit un jeton expiré et rejoue la requête', async () => {
    auth.ouvrirSession({ utilisateur: { nom: 'agent', role: 'agent' }, access: 'VIEUX', refresh: 'R1' });
    const promesse = firstValueFrom(TestBed.inject(HttpClient).get<unknown[]>('/api/demandes'));

    http.expectOne((r) => r.headers.get('Authorization') === 'Bearer VIEUX').flush({}, { status: 401, statusText: 'Unauthorized' });
    const refresh = http.expectOne('/api/auth/token/refresh');
    expect(refresh.request.body).toEqual({ refresh: 'R1' });
    refresh.flush({ access: 'NEUF' });
    http.expectOne((r) => r.headers.get('Authorization') === 'Bearer NEUF').flush([]);

    expect(await promesse).toEqual([]);
    expect(auth.token()).toBe('NEUF');
  });

  it('ferme la session si le rafraîchissement échoue', async () => {
    auth.ouvrirSession({ utilisateur: { nom: 'agent', role: 'agent' }, access: 'VIEUX', refresh: 'EXPIRE' });
    const promesse = firstValueFrom(TestBed.inject(HttpClient).get('/api/demandes')).catch(() => 'erreur');

    http.expectOne('/api/demandes').flush({}, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/auth/token/refresh').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(await promesse).toBe('erreur');
    expect(auth.connecte()).toBe(false);
  });
});
