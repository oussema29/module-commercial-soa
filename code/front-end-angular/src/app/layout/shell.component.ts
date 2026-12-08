import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { LIBELLE_ROLE, droitsDe } from '../core/droits';
import { ErreursService } from '../core/erreurs.service';

interface Entree {
  lien: string;
  libelle: string;
}

/** Cadre de l'application connectée : menu selon le rôle, en-tête, bandeau d'erreur. */
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="cadre">
      <nav class="menu" aria-label="Menu principal">
        <div class="marque">
          <div class="logo" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"></path></svg>
          </div>
          <span>Module commercial</span>
          <button class="replier" type="button" (click)="ouvert = !ouvert" [attr.aria-expanded]="ouvert" aria-label="Afficher le menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>
          </button>
        </div>
        <div class="liens" [class.ouvert]="ouvert">
          <a *ngFor="let e of entrees" [routerLink]="e.lien" routerLinkActive="actif" (click)="ouvert = false">{{ e.libelle }}</a>
        </div>
        <div class="compte" [class.ouvert]="ouvert">
          <div class="email">{{ email }}</div>
          <div class="role">Rôle : {{ libelleRole }}</div>
          <button type="button" (click)="auth.deconnecter()">Se déconnecter</button>
        </div>
      </nav>
      <main class="contenu">
        <div class="bandeau" *ngIf="erreurs.message | async as message" role="alert">
          <span>{{ message }}</span>
          <button type="button" (click)="erreurs.effacer()" aria-label="Fermer le message">×</button>
        </div>
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .cadre { display: flex; flex-wrap: wrap; min-height: 100vh; }
    .menu { flex: 1 0 232px; background: var(--nuit); color: #fff; padding: 22px 16px; display: flex; flex-direction: column; gap: 22px; }
    .marque { display: flex; align-items: center; gap: 10px; padding: 0 6px; font-family: var(--titre); font-weight: 700; font-size: 16px; }
    .logo { width: 32px; height: 32px; border-radius: 8px; background: var(--sarcelle); display: flex; align-items: center; justify-content: center; }
    .replier { display: none; margin-left: auto; background: none; border: 1px solid #3a4a6e; color: #e6ebf4; border-radius: 8px; width: 44px; height: 40px; cursor: pointer; align-items: center; justify-content: center; }
    .liens { display: flex; flex-direction: column; gap: 4px; }
    .liens a { min-height: 44px; display: flex; align-items: center; padding: 0 12px; border-radius: 8px; font-size: 14px; font-weight: 500; color: #c9d2e3; text-decoration: none; }
    .liens a:hover { background: #1c2b4d; color: #fff; }
    .liens a.actif { background: var(--nuit-2); color: #fff; font-weight: 600; }
    .compte { margin-top: auto; padding: 14px 10px 0; border-top: 1px solid #2b3a5c; display: flex; flex-direction: column; gap: 4px; }
    .email { font-size: 13px; color: #c9d2e3; word-break: break-all; }
    .role { font-size: 12px; color: #9fb0cc; }
    .compte button { margin-top: 8px; align-self: flex-start; background: none; border: 1px solid #3a4a6e; color: #e6ebf4; border-radius: 6px; padding: 8px 12px; font-size: 13px; cursor: pointer; }
    .contenu { flex: 999 1 560px; min-width: 0; padding: 26px 32px 48px; display: flex; flex-direction: column; gap: 22px; }
    .bandeau { display: flex; justify-content: space-between; align-items: center; gap: 12px; background: var(--ambre-pale); color: var(--ambre); border-radius: 10px; padding: 10px 14px; font-size: 13.5px; font-weight: 500; }
    .bandeau button { background: none; border: none; color: inherit; font-size: 20px; cursor: pointer; width: 32px; height: 32px; }
    @media (max-width: 800px) {
      .menu { padding: 14px 16px; gap: 12px; }
      .replier { display: inline-flex; }
      .liens, .compte { display: none; }
      .liens.ouvert, .compte.ouvert { display: flex; }
      .compte { margin-top: 0; }
      .contenu { padding: 18px 16px 40px; }
    }
  `],
})
export class ShellComponent implements OnDestroy {
  ouvert = false;
  readonly entrees: Entree[];
  readonly email: string;
  readonly libelleRole: string;
  private readonly abonnement: Subscription;

  constructor(public auth: AuthService, public erreurs: ErreursService, router: Router) {
    const role = auth.role!;
    const droits = droitsDe(role);
    this.email = auth.session?.email ?? '';
    this.libelleRole = LIBELLE_ROLE[role];
    this.entrees = [
      { lien: '/accueil', libelle: 'Accueil' },
      { lien: '/clients', libelle: 'Clients' },
      ...(droits.devis ? [{ lien: '/devis', libelle: 'Devis' }] : []),
      { lien: '/campagnes', libelle: 'Campagnes' },
      { lien: '/referentiels', libelle: 'Référentiels' },
    ];
    // Le bandeau d'erreur concerne la page affichée : il disparaît quand on change de page
    this.abonnement = router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => erreurs.effacer());
  }

  ngOnDestroy(): void {
    this.abonnement.unsubscribe();
  }
}
