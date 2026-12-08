import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin, map, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { droitsDe } from '../core/droits';
import { entier, montant, pourcentage } from '../core/format';
import { Role, StatistiquesCampagnes, StatistiquesClients, StatistiquesDevis } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';

interface Chiffre {
  libelle: string;
  valeur: string;
  detail: string;
}

interface Donnees {
  clients: StatistiquesClients;
  devis: StatistiquesDevis | null;
  campagnes: StatistiquesCampagnes;
}

/** Les quatre chiffres de chaque rôle (plan-detaille.md, incrément 1). */
export function chiffresDuRole(role: Role, d: Donnees): Chiffre[] {
  const c = d.clients;
  const k = d.campagnes;
  const v = d.devis;
  if (role === 'COMMERCIAL' && v) {
    return [
      { libelle: 'Prospects', valeur: entier(c.parStatut.PROSPECT), detail: 'À qualifier et convertir' },
      { libelle: 'Clients', valeur: entier(c.parStatut.CLIENT), detail: `${entier(c.parStatut.INACTIF)} inactif(s)` },
      { libelle: 'Devis acceptés', valeur: entier(v.parStatut.ACCEPTE), detail: `Taux d'acceptation ${pourcentage(v.tauxAcceptation)}` },
      { libelle: "Chiffre d'affaires accepté", valeur: montant(v.montantHTAccepte), detail: "Hors taxes · toute l'équipe" },
    ];
  }
  if (role === 'MARKETING') {
    return [
      { libelle: 'Campagnes actives', valeur: entier(k.parStatut.ACTIVE), detail: `${entier(k.parStatut.SUSPENDUE)} suspendue(s)` },
      { libelle: 'En brouillon', valeur: entier(k.parStatut.BROUILLON), detail: 'À préparer avant lancement' },
      { libelle: 'Terminées', valeur: entier(k.parStatut.TERMINEE), detail: `${entier(k.total)} campagnes au total` },
      { libelle: 'Nouveaux prospects', valeur: entier(c.venusDeCampagnes), detail: 'Fiches créées par les campagnes' },
    ];
  }
  // Direction et administrateur
  return [
    { libelle: 'Clients', valeur: entier(c.parStatut.CLIENT), detail: `${entier(c.parStatut.PROSPECT)} prospects en plus` },
    { libelle: 'Devis envoyés', valeur: entier(v?.parStatut.ENVOYE), detail: `${montant(v?.montantTTCEnAttente)} TTC en attente` },
    { libelle: 'Devis acceptés', valeur: entier(v?.parStatut.ACCEPTE), detail: `${montant(v?.montantHTAccepte)} HT` },
    { libelle: 'Campagnes actives', valeur: entier(k.parStatut.ACTIVE), detail: `${entier(k.total)} campagnes au total` },
  ];
}

@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, RouterLink, EnteteComponent, EtatComponent],
  template: `
    <app-entete titre="Tableau de bord" [miettes]="[{ libelle: 'Accueil' }]"></app-entete>

    <ng-container *ngIf="chiffres$ | async as etat">
      <app-etat [etat]="etat"></app-etat>
      <div class="chiffres" *ngIf="etat.statut === 'pret'">
        <div class="chiffre" *ngFor="let c of etat.donnee">
          <div class="libelle">{{ c.libelle }}</div>
          <div class="valeur">{{ c.valeur }}</div>
          <div class="discret">{{ c.detail }}</div>
        </div>
      </div>
    </ng-container>

    <section class="carte config" *ngIf="config$ | async as etat">
      <h2>Ce que vous configurez</h2>
      <app-etat [etat]="etat"></app-etat>
      <ng-container *ngIf="etat.statut === 'pret'">
        <a *ngFor="let c of etat.donnee" routerLink="/referentiels" class="element">
          <span class="nb">{{ c.nombre }}</span><span>{{ c.libelle }}</span>
        </a>
      </ng-container>
    </section>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 22px; }
    .chiffres { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
    .chiffre { background: #fff; border: 1px solid var(--bord); border-radius: 12px; padding: 18px; display: flex; flex-direction: column; gap: 6px; }
    .libelle { font-size: 13px; color: var(--discret); font-weight: 500; }
    .valeur { font-family: var(--titre); font-size: 30px; font-weight: 700; }
    .config { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 18px; }
    .config h2 { flex: 1 1 200px; }
    .element { background: var(--fond); border: 1px solid var(--bord); border-radius: 10px; padding: 10px 14px; display: flex; align-items: baseline; gap: 8px; min-height: 44px; text-decoration: none; color: var(--texte-2); }
    .nb { font-family: var(--titre); font-weight: 700; font-size: 20px; color: var(--nuit); }
  `],
})
export class AccueilComponent {
  readonly chiffres$: Observable<Etat<Chiffre[]>>;
  readonly config$: Observable<Etat<{ nombre: number; libelle: string }[]>> | null;

  constructor(api: ApiService, auth: AuthService) {
    const role = auth.role!;
    const droits = droitsDe(role);
    this.chiffres$ = suivre(
      forkJoin({
        clients: api.statistiquesClients(),
        devis: droits.devis ? api.statistiquesDevis() : of(null),
        campagnes: api.statistiquesCampagnes(),
      }).pipe(map((d) => chiffresDuRole(role, d))),
    );
    // Seul l'administrateur configure les référentiels : il en voit le nombre
    this.config$ = role !== 'ADMIN' ? null : suivre(
      forkJoin({ categories: api.categories(), produits: api.produits(), taxes: api.taxes(), canaux: api.canaux() }).pipe(
        map((r) => [
          { nombre: r.categories.length, libelle: 'catégories' },
          { nombre: r.produits.length, libelle: 'produits' },
          { nombre: r.taxes.length, libelle: 'taxes' },
          { nombre: r.canaux.length, libelle: 'canaux' },
        ]),
      ),
    );
  }
}
