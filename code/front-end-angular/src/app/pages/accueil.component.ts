import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin, map, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { droitsDe } from '../core/droits';
import { EntierPipe, LIBELLES, MontantPipe, PourcentagePipe, entier, montant, pourcentage } from '../core/format';
import {
  PerformancesCampagnes, Role, StatistiquesCampagnes, StatistiquesClients, StatistiquesDevis,
} from '../core/models';
import { Barre, BarresComponent, COULEURS } from '../shared/barres.component';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';
import { StatutComponent } from '../shared/statut.component';

interface Chiffre {
  libelle: string;
  valeur: string;
  detail: string;
}

interface Donnees {
  clients: StatistiquesClients;
  devis: StatistiquesDevis | null;
  campagnes: StatistiquesCampagnes;
  performances: PerformancesCampagnes | null;
}

interface Vue {
  chiffres: Chiffre[];
  barresClients: Barre[];
  lignesCategories: string;
  devis: StatistiquesDevis | null;
  barresDevis: Barre[];
  barresCampagnes: Barre[];
  performances: PerformancesCampagnes | null;
  /** Prospects acquis par campagne : fiches créées dans Customer (pas le compteur de formulaires de Campaign). */
  prospects: Map<string, number>;
  totalProspects: number;
}

/** Les quatre chiffres de chaque rôle (plan-detaille.md, incrément 1). */
export function chiffresDuRole(role: Role, d: Pick<Donnees, 'clients' | 'devis' | 'campagnes'>): Chiffre[] {
  const c = d.clients;
  const k = d.campagnes;
  const v = d.devis;
  if (role === 'COMMERCIAL' && v) {
    return [
      { libelle: 'Prospects', valeur: entier(c.parStatut.PROSPECT), detail: 'À qualifier et convertir' },
      { libelle: 'Clients', valeur: entier(c.parStatut.CLIENT), detail: `+ ${entier(c.parStatut.INACTIF)} inactif(s), non comptés` },
      { libelle: 'Devis acceptés', valeur: entier(v.parStatut.ACCEPTE), detail: `Taux d'acceptation ${pourcentage(v.tauxAcceptation)}` },
      { libelle: "Chiffre d'affaires accepté", valeur: montant(v.montantHTAccepte), detail: "Hors taxes · toute l'équipe" },
    ];
  }
  if (role === 'MARKETING') {
    return [
      { libelle: 'Campagnes actives', valeur: entier(k.parStatut.ACTIVE), detail: `${entier(k.parStatut.SUSPENDUE)} suspendue(s)` },
      { libelle: 'En brouillon', valeur: entier(k.parStatut.BROUILLON), detail: 'À préparer avant lancement' },
      { libelle: 'Terminées', valeur: entier(k.parStatut.TERMINEE), detail: `${entier(k.total)} campagnes au total` },
      { libelle: 'Prospects acquis', valeur: entier(c.venusDeCampagnes), detail: 'Inconnus venus par le formulaire des campagnes' },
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

function vue(role: Role, d: Donnees): Vue {
  const c = d.clients;
  const v = d.devis;
  const k = d.campagnes;
  return {
    chiffres: chiffresDuRole(role, d),
    barresClients: [
      { libelle: LIBELLES.client.PROSPECT, valeur: c.parStatut.PROSPECT, couleur: COULEURS.bleu },
      { libelle: LIBELLES.client.CLIENT, valeur: c.parStatut.CLIENT, couleur: COULEURS.vert },
      { libelle: LIBELLES.client.INACTIF, valeur: c.parStatut.INACTIF, couleur: COULEURS.gris },
    ],
    lignesCategories: [
      `Particuliers ${c.parType.PARTICULIER} · Entreprises ${c.parType.ENTREPRISE}`,
      'Par catégorie : ' + [...c.parCategorie.map((x) => `${x.nom} ${x.total}`), `sans catégorie ${c.sansCategorie}`].join(' · '),
    ].join('\n'),
    devis: v,
    barresDevis: !v ? [] : [
      { libelle: LIBELLES.devis.BROUILLON, valeur: v.parStatut.BROUILLON, couleur: COULEURS.gris },
      { libelle: LIBELLES.devis.ENVOYE, valeur: v.parStatut.ENVOYE, couleur: COULEURS.bleu },
      { libelle: LIBELLES.devis.ACCEPTE, valeur: v.parStatut.ACCEPTE, couleur: COULEURS.vert },
      { libelle: LIBELLES.devis.REFUSE, valeur: v.parStatut.REFUSE, couleur: COULEURS.brique },
      { libelle: `${LIBELLES.devis.EXPIRE} ou ${LIBELLES.devis.ANNULE.toLowerCase()}`, valeur: v.parStatut.EXPIRE + v.parStatut.ANNULE, couleur: COULEURS.gris },
    ],
    barresCampagnes: [
      { libelle: LIBELLES.campagne.ACTIVE, valeur: k.parStatut.ACTIVE, couleur: COULEURS.vert },
      { libelle: LIBELLES.campagne.SUSPENDUE, valeur: k.parStatut.SUSPENDUE, couleur: COULEURS.ambre },
      { libelle: LIBELLES.campagne.BROUILLON, valeur: k.parStatut.BROUILLON, couleur: COULEURS.gris },
      { libelle: LIBELLES.campagne.TERMINEE, valeur: k.parStatut.TERMINEE, couleur: COULEURS.gris },
    ],
    performances: d.performances,
    prospects: new Map(c.parCampagneSource.map((p) => [p.campagneId, p.total])),
    totalProspects: c.venusDeCampagnes,
  };
}

/** Devis acceptés sans campagne : différence entre les statistiques de Quotation et les totaux de performance. */
export function horsCampagne(v: Pick<Vue, 'devis' | 'performances'>): { devis: number; montant: number } | null {
  if (!v.devis || !v.performances) return null;
  const devis = v.devis.parStatut.ACCEPTE - v.performances.totaux.devisAcceptes;
  const montant = v.devis.montantHTAccepte - v.performances.totaux.chiffreAffairesAttribue;
  return devis > 0 ? { devis, montant } : null;
}

@Component({
  selector: 'app-accueil',
  standalone: true,
  imports: [
    NgFor, NgIf, AsyncPipe, RouterLink, EnteteComponent, EtatComponent, BarresComponent, StatutComponent,
    MontantPipe, EntierPipe, PourcentagePipe,
  ],
  template: `
    <app-entete titre="Tableau de bord" [miettes]="[{ libelle: 'Accueil' }]"></app-entete>

    <ng-container *ngIf="vue$ | async as etat">
      <app-etat [etat]="etat"></app-etat>
      <ng-container *ngIf="etat.statut === 'pret'">
        <div class="chiffres">
          <div class="chiffre" *ngFor="let c of etat.donnee.chiffres">
            <div class="libelle">{{ c.libelle }}</div>
            <div class="valeur">{{ c.valeur }}</div>
            <div class="discret">{{ c.detail }}</div>
          </div>
        </div>

        <section class="carte config" *ngIf="config$ | async as conf">
          <h2>Ce que vous configurez</h2>
          <app-etat [etat]="conf"></app-etat>
          <ng-container *ngIf="conf.statut === 'pret'">
            <a *ngFor="let c of conf.donnee" routerLink="/referentiels" class="element">
              <span class="nb">{{ c.nombre }}</span><span>{{ c.libelle }}</span>
            </a>
          </ng-container>
        </section>

        <div class="grille">
          <section class="carte">
            <h2>Clients par statut</h2>
            <app-barres [barres]="etat.donnee.barresClients"></app-barres>
            <div class="discret pied">{{ etat.donnee.lignesCategories }}</div>
          </section>
          <section class="carte" *ngIf="etat.donnee.devis as d">
            <div class="titre-ligne"><h2>Devis par statut</h2><span class="taux">Taux d'acceptation {{ d.tauxAcceptation | pourcentage }}</span></div>
            <app-barres [barres]="etat.donnee.barresDevis"></app-barres>
            <div class="discret pied">Accepté : {{ d.montantHTAccepte | montant }} HT · en attente : {{ d.montantTTCEnAttente | montant }} TTC</div>
          </section>
          <section class="carte">
            <h2>Campagnes par statut</h2>
            <app-barres [barres]="etat.donnee.barresCampagnes"></app-barres>
          </section>
        </div>

        <section class="carte" *ngIf="etat.donnee.performances as p">
          <h2>Performance des campagnes</h2>
          <div class="defile" *ngIf="p.contenu.length; else aucune">
            <table class="t perf">
              <thead><tr>
                <th scope="col">Campagne</th><th scope="col">Statut</th><th scope="col" class="nombre">Budget prévu (DT)</th>
                <th scope="col" class="nombre">Dépensé (DT)</th><th scope="col" class="nombre">Clics</th>
                <th scope="col" class="nombre">Prospects acquis</th><th scope="col" class="nombre">Clients intéressés</th>
                <th scope="col" class="nombre">Devis acceptés</th><th scope="col" class="nombre">CA HT (DT)</th>
                <th scope="col" class="nombre">CPC (DT)</th><th scope="col" class="nombre">ROI</th>
              </tr></thead>
              <tbody>
                <tr *ngFor="let l of p.contenu">
                  <td><a class="lien" [routerLink]="['/campagnes', l.campagneId]">{{ l.nom }}</a></td>
                  <td><app-statut genre="campagne" [valeur]="l.statut"></app-statut></td>
                  <td class="nombre">{{ l.montantPrevu | montant:false }}</td>
                  <td class="nombre">{{ l.montantDepense | montant:false }}</td>
                  <td class="nombre">{{ l.clics | entier }}</td>
                  <td class="nombre">{{ etat.donnee.prospects.get(l.campagneId) ?? 0 }}</td>
                  <td class="nombre">{{ l.clientsInteresses | entier }}</td>
                  <td class="nombre">{{ l.devisAcceptes | entier }}</td>
                  <td class="nombre">{{ l.chiffreAffairesAttribue | montant:false }}</td>
                  <td class="nombre">{{ l.cpc | montant:false }}</td>
                  <td class="nombre"><strong>{{ l.roi | pourcentage }}</strong></td>
                </tr>
              </tbody>
              <tfoot><tr>
                <td>Total</td><td><br></td>
                <td class="nombre">{{ p.totaux.montantPrevu | montant:false }}</td>
                <td class="nombre">{{ p.totaux.montantDepense | montant:false }}</td>
                <td class="nombre">{{ p.totaux.clics | entier }}</td>
                <td class="nombre">{{ etat.donnee.totalProspects }}</td>
                <td class="nombre">{{ p.totaux.clientsInteresses | entier }}</td>
                <td class="nombre">{{ p.totaux.devisAcceptes | entier }}</td>
                <td class="nombre">{{ p.totaux.chiffreAffairesAttribue | montant:false }}</td>
                <td class="nombre">{{ p.totaux.cpc | montant:false }}</td>
                <td class="nombre">{{ p.totaux.roi | pourcentage }}</td>
              </tr></tfoot>
            </table>
          </div>
          <ng-template #aucune><p class="discret">Aucune campagne pour l'instant.</p></ng-template>
          <p class="discret" *ngIf="horsCampagne(etat.donnee) as h">Hors campagne (devis sans campagne liée) :
            {{ h.devis | entier }} devis accepté(s), {{ h.montant | montant }} HT. Avec les totaux ci-dessus, on retrouve
            les {{ etat.donnee.devis?.parStatut?.ACCEPTE | entier }} devis acceptés du module.</p>
          <div class="discret">« — » : rien n'a été dépensé ou aucun clic. CA : devis acceptés liés à la campagne, hors taxes.
            Prospects acquis : un inconnu a rempli le formulaire de la campagne et une fiche a été créée pour lui (une seule par e-mail) ; il reste compté s'il devient client.</div>
        </section>
      </ng-container>
    </ng-container>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 22px; }
    .chiffres { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-bottom: 22px; }
    .chiffre { background: #fff; border: 1px solid var(--bord); border-radius: 12px; padding: 18px; display: flex; flex-direction: column; gap: 6px; }
    .libelle { font-size: 13px; color: var(--discret); font-weight: 500; }
    .valeur { font-family: var(--titre); font-size: 30px; font-weight: 700; }
    .config { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 18px; margin-bottom: 22px; }
    .config h2 { flex: 1 1 200px; }
    .element { background: var(--fond); border: 1px solid var(--bord); border-radius: 10px; padding: 10px 14px; display: flex; align-items: baseline; gap: 8px; min-height: 44px; text-decoration: none; color: var(--texte-2); }
    .nb { font-family: var(--titre); font-weight: 700; font-size: 20px; color: var(--nuit); }
    .grille { margin-bottom: 22px; }
    .titre-ligne { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; }
    .taux { font-size: 12.5px; color: var(--sarcelle-fonce); font-weight: 600; }
    .pied { border-top: 1px solid var(--bord-leger); padding-top: 10px; white-space: pre-line; }
    /* 11 colonnes : en-têtes sur deux lignes, unité dans l'en-tête, marges réduites ; tout tient dès 1280 px de large. */
    .perf { font-size: 13px; }
    .perf th { white-space: normal; vertical-align: bottom; line-height: 1.3; padding: 8px 7px; }
    .perf td { padding: 10px 7px; }
    .perf th:first-child, .perf td:first-child { padding-left: 12px; min-width: 130px; }
    .perf th:last-child, .perf td:last-child { padding-right: 12px; }
  `],
})
export class AccueilComponent {
  readonly horsCampagne = horsCampagne;
  readonly vue$: Observable<Etat<Vue>>;
  readonly config$: Observable<Etat<{ nombre: number; libelle: string }[]>> | null;

  constructor(api: ApiService, auth: AuthService) {
    const role = auth.role!;
    const droits = droitsDe(role);
    this.vue$ = suivre(
      forkJoin({
        clients: api.statistiquesClients(),
        devis: droits.devis ? api.statistiquesDevis() : of(null),
        campagnes: api.statistiquesCampagnes(),
        performances: droits.performance ? api.performances() : of(null),
      }).pipe(map((d) => vue(role, d))),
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
