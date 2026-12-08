import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginReponse, Role } from './models';

export interface Session {
  jeton: string;
  role: Role;
  utilisateurId: string;
  email: string;        // le jeton n'a pas de nom : on affiche l'e-mail saisi
  expireLe: number;     // en millisecondes
}

const CLE = 'commercial.session';

/** Champs du JWT utilisés par l'interface : sub (identifiant), role, exp (secondes). */
export function lireJeton(jeton: string): { sub: string; role: Role; exp: number } | null {
  try {
    const charge = jeton.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(atob(charge).split('').map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly session$ = new BehaviorSubject<Session | null>(this.lire());
  readonly changements = this.session$.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  get session(): Session | null {
    const s = this.session$.value;
    if (s && s.expireLe <= Date.now()) {
      this.effacer();
      return null;
    }
    return s;
  }

  get role(): Role | null {
    return this.session?.role ?? null;
  }

  connecter(email: string, motDePasse: string): Observable<LoginReponse> {
    return this.http.post<LoginReponse>(`${environment.api}/login`, { email, motDePasse }).pipe(
      tap((r) => {
        const contenu = lireJeton(r.jeton);
        const session: Session = {
          jeton: r.jeton,
          role: r.role,
          utilisateurId: contenu?.sub ?? r.utilisateurId,
          email: email.trim(),
          expireLe: contenu?.exp ? contenu.exp * 1000 : Date.now() + r.expireDans * 1000,
        };
        localStorage.setItem(CLE, JSON.stringify(session));
        this.session$.next(session);
      }),
    );
  }

  deconnecter(raison?: 'expiree'): void {
    this.effacer();
    this.router.navigate(['/connexion'], raison ? { queryParams: { raison } } : {});
  }

  private effacer(): void {
    localStorage.removeItem(CLE);
    if (this.session$.value) {
      this.session$.next(null);
    }
  }

  private lire(): Session | null {
    try {
      const s = JSON.parse(localStorage.getItem(CLE) ?? 'null') as Session | null;
      return s && s.expireLe > Date.now() ? s : null;
    } catch {
      return null;
    }
  }
}
