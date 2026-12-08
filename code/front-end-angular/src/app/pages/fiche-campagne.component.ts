import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Droits, droitsDe } from '../core/droits';
import { DateFrPipe, EntierPipe, LIBELLES, MontantPipe, PourcentagePipe } from '../core/format';
import { Campagne, Categorie, Client, Contenu, Devis, Invitation, Performance, PublicCible } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';
import { StatutComponent } from '../shared/statut.component';
import { telecharger } from '../shared/telechargement';

interface Interesse {
  clientId: string;
  nom: string;
  date: string;
}

interface Vue {
  campagne: Campagne;
  interesses: Interesse[];
  prospects: Client[];
  /** Prospects acquis passés depuis au statut CLIENT. */
  convertis: number;
  invitations: Invitation[];
  echecs: Invitation[];
  devis: Devis[] | null;
  performance: Performance | null;
  publics: string[];
  contenus: Contenu[];
}

/**
 * Fiche campagne. Pour tous : informations, clients intéressés, prospects acquis, invitations (adresses à corriger).
 * Devis liés : rôles qui lisent les devis. Performance, publics, contenus, rapport PDF : rôles qui lisent la performance.
 */
@Component({
  selector: 'app-fiche-campagne',
  standalone: true,
  imports: [
    NgFor, NgIf, AsyncPipe, RouterLink, EnteteComponent, EtatComponent, StatutComponent,
    MontantPipe, EntierPipe, PourcentagePipe, DateFrPipe,
  ],
  template: `
    <ng-container *ngIf="vue$ | async as etat">
      <app-entete [titre]="etat.statut === 'pret' ? etat.donnee.campagne.nom : 'Campagne'"
                  [miettes]="[{ libelle: 'Campagnes', lien: '/campagnes' }, { libelle: 'Fiche campagne' }]"></app-entete>
      <app-etat [etat]="etat"></app-etat>
      <ng-container *ngIf="etat.statut === 'pret'">
        <section class="carte entete-camp">
          <div class="infos">
            <div><div class="cle">Statut</div><div class="val"><app-statut genre="campagne" [valeur]="etat.donnee.campagne.statut"></app-statut></div></div>
            <div><div class="cle">Objectif</div><div class="val">{{ objectifs[etat.donnee.campagne.objectif] ?? etat.donnee.campagne.objectif }}</div></div>
            <div><div class="cle">Période</div><div class="val">{{ etat.donnee.campagne.dateDebut | dateFr }} – {{ etat.donnee.campagne.dateFin | dateFr }}</div></div>
            <div><div class="cle">Prospects acquis</div><div class="val">{{ etat.donnee.prospects.length }}</div></div>
          </div>
          <div class="pdf" *ngIf="droits.performance">
            <button type="button" class="bouton" (click)="rapport(etat.donnee.campagne)" [disabled]="enCours">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"></path></svg>
              {{ enCours ? 'Préparation…' : 'Rapport PDF' }}
            </button>
            <span class="discret" *ngIf="erreurPdf" role="alert">Le rapport n'a pas pu être généré.</span>
          </div>
        </section>

        <section class="carte mesures" *ngIf="etat.donnee.performance as p">
          <div><div class="cle">Budget prévu</div><div class="mesure">{{ p.montantPrevu | montant }}</div></div>
          <div><div class="cle">Dépensé</div><div class="mesure">{{ p.montantDepense | montant }}</div></div>
          <div><div class="cle">Impressions</div><div class="mesure">{{ p.impressions | entier }}</div></div>
          <div><div class="cle">Clics</div><div class="mesure">{{ p.clics | entier }}</div></div>
          <div><div class="cle">Clients intéressés</div><div class="mesure">{{ p.clientsInteresses | entier }}</div></div>
          <div><div class="cle">Devis acceptés</div><div class="mesure">{{ p.devisAcceptes | entier }}</div></div>
          <div><div class="cle">CA (HT)</div><div class="mesure">{{ p.chiffreAffairesAttribue | montant }}</div></div>
          <div><div class="cle">CPC</div><div class="mesure">{{ p.cpc | montant }}</div></div>
          <div><div class="cle">ROI</div><div class="mesure">{{ p.roi | pourcentage }}</div></div>
        </section>

        <div class="grille">
          <section class="carte">
            <h2>Clients intéressés</h2>
            <div class="ligne" *ngFor="let r of etat.donnee.interesses">
              <a class="lien" [routerLink]="['/clients', r.clientId]">{{ r.nom }}</a><span class="discret">{{ r.date | dateFr }}</span>
            </div>
            <p class="discret" *ngIf="!etat.donnee.interesses.length">Aucune réponse pour l'instant.</p>
          </section>
          <section class="carte">
            <h2>Prospects acquis ({{ etat.donnee.prospects.length }})</h2>
            <p class="discret">Inconnus qui ont rempli le formulaire de la campagne : une fiche a été créée pour chacun (une seule par e-mail).
              <ng-container *ngIf="etat.donnee.convertis"> Dont {{ etat.donnee.convertis }} devenu(s) client(s) depuis.</ng-container>
              À droite, le statut d'aujourd'hui.</p>
            <div class="ligne" *ngFor="let c of etat.donnee.prospects">
              <a class="lien" [routerLink]="['/clients', c.id]">{{ c.nom }}</a><app-statut genre="client" [valeur]="c.statut"></app-statut>
            </div>
            <p class="discret" *ngIf="!etat.donnee.prospects.length">Aucun prospect acquis par cette campagne.</p>
          </section>
          <section class="carte">
            <div class="titre-ligne"><h2>Invitations</h2>
              <span class="discret">{{ etat.donnee.invitations.length
                ? (etat.donnee.invitations.length - etat.donnee.echecs.length) + ' envoyée(s) · ' + etat.donnee.echecs.length + ' en échec'
                : 'Aucune invitation (campagne non lancée ou sans clients existants)' }}</span></div>
            <div class="echec" *ngFor="let e of etat.donnee.echecs">
              <div class="titre-echec">Adresse à corriger</div>
              <a class="lien" [routerLink]="['/clients', e.clientId]">{{ e.nomDestinataire || 'Fiche client' }}</a>
              <div class="texte">{{ e.emailDestinataire }} — {{ e.erreurEnvoi }}</div>
            </div>
            <p class="discret" *ngIf="etat.donnee.invitations.length && !etat.donnee.echecs.length">Aucun envoi en échec.</p>
          </section>
        </div>

        <section class="carte" *ngIf="etat.donnee.devis as devis">
          <h2>Devis liés à la campagne</h2>
          <div class="defile" *ngIf="devis.length; else aucunDevis">
            <table class="t">
              <thead><tr><th scope="col">Référence</th><th scope="col">Client</th><th scope="col">Statut</th><th scope="col" class="nombre">Montant HT</th></tr></thead>
              <tbody>
                <tr *ngFor="let d of devis">
                  <td><a class="lien" [routerLink]="['/devis', d.id]">{{ d.reference }}</a></td>
                  <td><a class="lien" [routerLink]="['/clients', d.clientId]">{{ d.clientNom }}</a></td>
                  <td><app-statut genre="devis" [valeur]="d.statut"></app-statut></td>
                  <td class="nombre">{{ d.totalHT | montant }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #aucunDevis><p class="discret">Aucun devis lié.</p></ng-template>
        </section>

        <div class="grille" *ngIf="droits.performance">
          <section class="carte">
            <h2>Publics</h2>
            <div class="bloc" *ngFor="let p of etat.donnee.publics">{{ p }}</div>
            <p class="discret" *ngIf="!etat.donnee.publics.length">Aucun public défini.</p>
          </section>
          <section class="carte">
            <h2>Contenus</h2>
            <div class="bloc" *ngFor="let c of etat.donnee.contenus">
              <strong>{{ c.titre }}</strong>
              <div class="texte" *ngIf="c.texte">{{ c.texte }}</div>
              <div class="discret" *ngIf="c.produits.length">Produits : {{ nomsProduits(c) }}</div>
            </div>
            <p class="discret" *ngIf="!etat.donnee.contenus.length">Aucun contenu pour l'instant.</p>
          </section>
        </div>
      </ng-container>
    </ng-container>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 22px; }
    .entete-camp { flex-direction: row; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
    .infos { flex: 1 1 520px; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; }
    .cle { font-size: 12px; color: var(--discret); }
    .val { font-size: 14.5px; font-weight: 500; margin-top: 3px; }
    .pdf { display: flex; flex-direction: column; gap: 6px; align-items: flex-end; }
    .mesures { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 14px; }
    .mesure { font-family: var(--titre); font-size: 19px; font-weight: 700; margin-top: 3px; }
    .ligne { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 13.5px; }
    .titre-ligne { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 8px; }
    .echec { background: var(--ambre-pale); border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; }
    .titre-echec { font-size: 12px; font-weight: 600; color: var(--ambre); }
    .texte { font-size: 13px; color: var(--texte-2); }
    .bloc { border: 1px solid var(--bord-leger); border-radius: 8px; padding: 9px 12px; font-size: 13.5px; display: flex; flex-direction: column; gap: 3px; }
  `],
})
export class FicheCampagneComponent implements OnChanges {
  @Input() id!: string;
  readonly objectifs = LIBELLES.objectif;
  readonly droits: Droits;
  vue$!: Observable<Etat<Vue>>;
  enCours = false;
  erreurPdf = false;

  constructor(private api: ApiService, auth: AuthService) {
    this.droits = droitsDe(auth.role);
  }

  nomsProduits(c: Contenu): string {
    return c.produits.map((p) => p.produitNom).join(', ');
  }

  ngOnChanges(): void {
    const api = this.api;
    const id = this.id;
    const d = this.droits;
    // Les réponses ne donnent que l'identifiant du client : le nom est lu dans Customer (identifiant seul si la fiche manque)
    const interesses$ = api.reponses(id).pipe(
      switchMap((reponses) => !reponses.length ? of([] as Interesse[]) : forkJoin(reponses.map((r) => api.client(r.clientId).pipe(
        map((c) => ({ clientId: r.clientId, nom: c.nom, date: r.repondueLe })),
        catchError(() => of({ clientId: r.clientId, nom: r.clientId, date: r.repondueLe })),
      )))),
    );
    this.vue$ = suivre(forkJoin({
      campagne: api.campagne(id),
      interesses: interesses$,
      prospects: api.tousLesClients({ campagneSourceId: id }),
      invitations: api.invitations(id).pipe(map((p) => p.contenu)),
      devis: d.devis ? api.tousLesDevis({ campagneId: id }) : of(null),
      performance: d.performance ? api.performance(id) : of(null),
      publics: d.performance ? api.publics(id) : of([] as PublicCible[]),
      contenus: d.performance ? api.contenus(id) : of([] as Contenu[]),
      categories: d.performance ? api.categories() : of([] as Categorie[]),
    }).pipe(
      map((r) => ({
        campagne: r.campagne,
        interesses: r.interesses,
        prospects: r.prospects,
        convertis: r.prospects.filter((c) => c.statut === 'CLIENT').length,
        invitations: r.invitations,
        echecs: r.invitations.filter((i) => !!i.erreurEnvoi),
        devis: r.devis,
        performance: r.performance,
        publics: r.publics.map((p) => decrirePublic(p, r.categories)),
        contenus: r.contenus,
      })),
    ));
  }

  rapport(c: Campagne): void {
    this.enCours = true;
    this.erreurPdf = false;
    telecharger(this.api.pdf(`/campagnes/${c.id}/rapport`), `rapport-${c.nom}.pdf`, (erreur) => {
      this.enCours = false;
      this.erreurPdf = erreur;
    });
  }
}

export function decrirePublic(p: PublicCible, categories: Categorie[]): string {
  if (p.type === 'CLIENTS_EXISTANTS') {
    const cat = categories.find((c) => c.id === p.categorieClientId)?.nom ?? 'catégorie inconnue';
    return `Clients existants — ${cat}`;
  }
  const criteres = [
    p.ageMin || p.ageMax ? `${p.ageMin ?? '?'} à ${p.ageMax ?? '?'} ans` : null,
    p.localisation, p.centresInteret, p.description,
  ].filter((x) => !!x);
  return `Public externe — ${criteres.join(', ') || 'sans critère'}`;
}
