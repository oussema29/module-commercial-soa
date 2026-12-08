import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { LIBELLE_ROLE } from '../core/droits';
import { Role } from '../core/models';

/** Comptes FICTIFS du service de login provisoire (auth-service/application.yml), un par rôle. */
const DEMO: { role: Role; email: string; motDePasse: string }[] = [
  { role: 'COMMERCIAL', email: 'commercial@exemple.tn', motDePasse: 'commercial-demo-1' },
  { role: 'MARKETING', email: 'marketing@exemple.tn', motDePasse: 'marketing-demo-1' },
  { role: 'RESPONSABLE', email: 'responsable@exemple.tn', motDePasse: 'responsable-demo-1' },
  { role: 'ADMIN', email: 'admin@exemple.tn', motDePasse: 'admin-demo-1' },
];

@Component({
  selector: 'app-connexion',
  standalone: true,
  imports: [NgFor, NgIf, FormsModule],
  template: `
    <div class="fond">
      <form class="boite" (ngSubmit)="connecter()">
        <div class="marque">
          <div class="logo" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"></path></svg>
          </div>
          <span>Module commercial</span>
        </div>
        <div>
          <h1>Connexion</h1>
          <p class="discret">Clients, devis et campagnes, selon votre rôle.</p>
        </div>
        <div class="info" *ngIf="expiree" role="status">Votre session a expiré : reconnectez-vous.</div>
        <label>E-mail
          <input class="champ" type="email" name="email" [(ngModel)]="email" autocomplete="username" required>
        </label>
        <label>Mot de passe
          <input class="champ" type="password" name="motDePasse" [(ngModel)]="motDePasse" autocomplete="current-password" required>
        </label>
        <div class="erreur" *ngIf="erreur" role="alert">{{ erreur }}</div>
        <button class="bouton plein" type="submit" [disabled]="enCours || !email || !motDePasse">
          {{ enCours ? 'Connexion…' : 'Se connecter' }}
        </button>
        <div class="demo">
          <div class="titre-demo">Comptes de démonstration</div>
          <div class="choix">
            <button type="button" *ngFor="let d of demo" (click)="remplir(d)" [class.choisi]="email === d.email">{{ libelle[d.role] }}</button>
          </div>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .fond { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 40px 20px; background: var(--nuit); }
    .boite { width: 100%; max-width: 440px; background: #fff; border-radius: 16px; padding: 36px; display: flex; flex-direction: column; gap: 18px; }
    .marque { display: flex; align-items: center; gap: 10px; font-family: var(--titre); font-weight: 700; font-size: 18px; }
    .logo { width: 36px; height: 36px; border-radius: 9px; background: var(--sarcelle); display: flex; align-items: center; justify-content: center; }
    h1 { font-family: var(--titre); font-size: 26px; margin-bottom: 6px; }
    p { margin: 0; font-size: 14px; }
    label { display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; }
    .bouton { justify-content: center; height: 46px; font-size: 15px; }
    .erreur { background: var(--brique-pale); color: var(--brique); border-radius: 8px; padding: 10px 12px; font-size: 13px; }
    .info { background: var(--ambre-pale); color: var(--ambre); border-radius: 8px; padding: 10px 12px; font-size: 13px; }
    .demo { border-top: 1px solid var(--bord-leger); padding-top: 16px; display: flex; flex-direction: column; gap: 10px; }
    .titre-demo { font-size: 12px; font-weight: 600; color: var(--discret); text-transform: uppercase; letter-spacing: .06em; }
    .choix { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .choix button { min-height: 44px; border-radius: 8px; font-size: 13.5px; font-weight: 600; cursor: pointer; border: 1px solid #d5d9e0; background: #fff; color: #2b3140; }
    .choix button.choisi { border-color: var(--sarcelle); background: var(--sarcelle-pale); color: var(--sarcelle-fonce); }
  `],
})
export class ConnexionComponent {
  readonly demo = DEMO;
  readonly libelle = LIBELLE_ROLE;
  email = '';
  motDePasse = '';
  erreur = '';
  enCours = false;
  readonly expiree: boolean;

  constructor(private auth: AuthService, private router: Router, route: ActivatedRoute) {
    this.expiree = route.snapshot.queryParamMap.get('raison') === 'expiree';
  }

  remplir(d: { email: string; motDePasse: string }): void {
    this.email = d.email;
    this.motDePasse = d.motDePasse;
    this.erreur = '';
  }

  connecter(): void {
    this.enCours = true;
    this.erreur = '';
    this.auth.connecter(this.email, this.motDePasse).subscribe({
      next: () => this.router.navigate(['/accueil']),
      error: (e: HttpErrorResponse) => {
        this.enCours = false;
        this.erreur = e.status === 401 || e.status === 422 || e.status === 400
          ? 'E-mail ou mot de passe incorrect.'
          : 'Le service de connexion ne répond pas. Vérifiez que la passerelle et auth-service sont démarrés.';
      },
    });
  }
}
