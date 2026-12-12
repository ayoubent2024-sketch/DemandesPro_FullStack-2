// Modules 1.6, 2.1 et 3.5 — Authentification JWT contre l'API Django REST Framework.
//
//   POST /api/auth/token          { username, password } → { access, refresh }
//   POST /api/auth/token/refresh  { refresh }            → { access }
//   GET  /api/auth/moi                                    → { nom, role }
//
// Les jetons sont gardés en sessionStorage pour rester simple et lisible dans le cours.
// En production, préférez un cookie HttpOnly posé par le serveur (module 3.5).
import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, firstValueFrom, map, tap } from 'rxjs';
import { API_URL } from '../api';

export type Role = 'agent' | 'valideur' | 'admin';

export interface Utilisateur {
  nom: string;
  role: Role;
}

interface Session {
  utilisateur: Utilisateur;
  access: string;
  refresh: string;
}

const CLE_SESSION = 'demandespro.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly base = inject(API_URL);

  private readonly session = signal<Session | null>(lireSession());

  readonly utilisateur = computed(() => this.session()?.utilisateur ?? null);
  readonly token = computed(() => this.session()?.access ?? null);
  readonly connecte = computed(() => this.session() !== null);
  readonly peutValider = computed(() => {
    const role = this.utilisateur()?.role;
    return role === 'valideur' || role === 'admin';
  });

  /** Renvoie true si l'identifiant et le mot de passe sont acceptés par le serveur. */
  async connecter(nom: string, motDePasse: string): Promise<boolean> {
    try {
      const jetons = await firstValueFrom(
        this.http.post<{ access: string; refresh: string }>(`${this.base}/auth/token`, { username: nom, password: motDePasse }),
      );
      const utilisateur = await firstValueFrom(
        this.http.get<Utilisateur>(`${this.base}/auth/moi`, { headers: { Authorization: `Bearer ${jetons.access}` } }),
      );
      this.ouvrirSession({ utilisateur, ...jetons });
      return true;
    } catch {
      this.deconnecter();
      return false;
    }
  }

  /** Demande un nouveau jeton d'accès avec le jeton de rafraîchissement. */
  rafraichir(): Observable<string> {
    const refresh = this.session()?.refresh;
    return this.http.post<{ access: string }>(`${this.base}/auth/token/refresh`, { refresh }).pipe(
      map((r) => r.access),
      tap((access) => this.session.update((s) => (s ? this.ecrire({ ...s, access }) : s))),
    );
  }

  peutRafraichir(): boolean {
    return !!this.session()?.refresh;
  }

  /** Session expirée (rafraîchissement refusé) : retour à la page de connexion. */
  expirer(): void {
    const retour = this.router.url;
    this.deconnecter();
    void this.router.navigate(['/connexion'], { queryParams: { retour } });
  }

  deconnecter(): void {
    this.session.set(null);
    this.ecrire(null);
  }

  /** Utilisé après la connexion, et par les tests pour simuler un utilisateur connecté. */
  ouvrirSession(s: Session): void {
    this.session.set(this.ecrire(s));
  }

  private ecrire<T extends Session | null>(s: T): T {
    try {
      if (s) sessionStorage.setItem(CLE_SESSION, JSON.stringify(s));
      else sessionStorage.removeItem(CLE_SESSION);
    } catch {
      /* stockage indisponible : la session reste en mémoire */
    }
    return s;
  }
}

function lireSession(): Session | null {
  try {
    const brut = sessionStorage.getItem(CLE_SESSION);
    return brut ? (JSON.parse(brut) as Session) : null;
  } catch {
    return null;
  }
}
