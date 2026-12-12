import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthService } from './auth.service';

describe('authGuard', () => {
  const executer = () =>
    TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/demandes' } as RouterStateSnapshot),
    );

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('redirige vers /connexion si personne n’est connecté', () => {
    const resultat = executer() as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultat)).toBe('/connexion?retour=%2Fdemandes');
  });

  it('laisse passer un utilisateur connecté', () => {
    TestBed.inject(AuthService).ouvrirSession({ utilisateur: { nom: 'agent', role: 'agent' }, access: 'a', refresh: 'r' });
    expect(executer()).toBe(true);
  });
});
