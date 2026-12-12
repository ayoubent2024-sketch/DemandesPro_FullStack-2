// Exercice niveau 3 — la liste demande une page au serveur, et revient à la page 1 quand le filtre change.
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ListeDemandes } from './liste-demandes';

describe('ListeDemandes : pagination serveur', () => {
  let http: HttpTestingController;

  const page = (count: number, n: number) => ({
    count,
    next: null,
    previous: null,
    results: Array.from({ length: n }, (_, i) => ({ id: String(i), titre: `D${i}`, demandeur: 'X', email: 'x@example.dz', statut: 'soumise', dateDepot: '2026-12-01' })),
  });
  const liste = (): TestRequest => http.expectOne((r) => r.url === '/api/demandes');

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });

  // whenStable() attend la fin des requêtes HTTP : on avance donc avec TestBed.tick(),
  // on répond aux requêtes, et seulement ensuite on attend la stabilité.
  function creer() {
    const fixture = TestBed.createComponent(ListeDemandes);
    TestBed.tick();
    http.match('/api/demandes/stats').forEach((r) => r.flush({ brouillon: 0, soumise: 12, validee: 0, rejetee: 0 }));
    return fixture;
  }

  it('demande la page 1 avec la taille de page', async () => {
    const fixture = creer();
    const req = liste();
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('page_size')).toBe('5');
    expect(req.request.params.has('statut')).toBe(false);
    req.flush(page(12, 5));
    await fixture.whenStable();
    expect(fixture.componentInstance.total()).toBe(12);
    expect(fixture.componentInstance.nbPages()).toBe(3);
    expect(fixture.componentInstance.pageCourante().length).toBe(5);
  });

  it('charge la page suivante, puis revient à la page 1 quand le filtre change', async () => {
    const fixture = creer();
    const composant = fixture.componentInstance;
    liste().flush(page(12, 5));
    await fixture.whenStable();

    composant.suivante();
    TestBed.tick();
    const req2 = liste();
    expect(req2.request.params.get('page')).toBe('2');
    req2.flush(page(12, 5));
    await fixture.whenStable();

    composant.filtre.set('validee');
    TestBed.tick();
    const req = liste();
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('statut')).toBe('validee');
    req.flush(page(1, 1));
  });
});
