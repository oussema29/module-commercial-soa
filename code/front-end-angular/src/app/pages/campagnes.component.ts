import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, combineLatest, forkJoin, map } from 'rxjs';
import { ApiService } from '../core/api.service';
import { DateFrPipe, LIBELLES } from '../core/format';
import { Campagne } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';
import { StatutComponent } from '../shared/statut.component';

/** Liste courte, chargée entière (GET /campagnes n'a pas de filtre) : recherche et filtre se font dans le navigateur. */
@Component({
  selector: 'app-campagnes',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, FormsModule, RouterLink, EnteteComponent, EtatComponent, StatutComponent, DateFrPipe],
  template: `
    <app-entete titre="Campagnes" [miettes]="[{ libelle: 'Accueil', lien: '/accueil' }, { libelle: 'Campagnes' }]"></app-entete>
    <section class="carte">
      <div class="filtres">
        <label class="recherche"><span class="visuellement-cache">Rechercher une campagne</span>
          <input class="champ" type="search" placeholder="Rechercher une campagne…" [ngModel]="q" (ngModelChange)="q = $event; critere$.next({ q: $event, statut })">
        </label>
        <div class="pastilles" role="group" aria-label="Statut">
          <button type="button" class="pastille" *ngFor="let s of statuts" [class.active]="statut === s.valeur" [attr.aria-pressed]="statut === s.valeur" (click)="statut = s.valeur; critere$.next({ q, statut })">{{ s.libelle }}</button>
        </div>
      </div>
      <ng-container *ngIf="vue$ | async as etat">
        <app-etat [etat]="etat"></app-etat>
        <ng-container *ngIf="etat.statut === 'pret'">
          <div class="defile" *ngIf="etat.donnee.liste.length; else vide">
            <table class="t">
              <thead><tr><th scope="col">Campagne</th><th scope="col">Objectif</th><th scope="col">Statut</th><th scope="col">Période</th><th scope="col" class="nombre">Prospects acquis</th></tr></thead>
              <tbody>
                <tr *ngFor="let c of etat.donnee.liste">
                  <td><a class="lien" [routerLink]="['/campagnes', c.id]">{{ c.nom }}</a></td>
                  <td>{{ objectifs[c.objectif] ?? c.objectif }}</td>
                  <td><app-statut genre="campagne" [valeur]="c.statut"></app-statut></td>
                  <td>{{ c.dateDebut | dateFr }} – {{ c.dateFin | dateFr }}</td>
                  <td class="nombre">{{ etat.donnee.prospects.get(c.id) ?? 0 }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #vide><p class="discret">Aucune campagne ne correspond.</p></ng-template>
          <div class="discret">{{ etat.donnee.liste.length }} sur {{ etat.donnee.total }} campagnes · Prospects acquis : un inconnu a rempli le formulaire de la campagne et une fiche a été créée pour lui (une seule par e-mail) ; il reste compté s'il devient client.</div>
        </ng-container>
      </ng-container>
    </section>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 22px; }
    .filtres { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .recherche { flex: 1 1 240px; }
    .recherche .champ { width: 100%; }
  `],
})
export class CampagnesComponent {
  readonly objectifs = LIBELLES.objectif;
  readonly statuts = [
    { valeur: '', libelle: 'Toutes' }, { valeur: 'ACTIVE', libelle: 'Actives' }, { valeur: 'SUSPENDUE', libelle: 'Suspendues' },
    { valeur: 'BROUILLON', libelle: 'Brouillons' }, { valeur: 'TERMINEE', libelle: 'Terminées' },
  ];
  q = '';
  statut = '';
  readonly critere$ = new BehaviorSubject({ q: '', statut: '' });
  readonly vue$: Observable<Etat<{ liste: Campagne[]; total: number; prospects: Map<string, number> }>>;

  constructor(api: ApiService) {
    const donnees$ = forkJoin({ campagnes: api.campagnes(), stats: api.statistiquesClients() });
    this.vue$ = combineLatest([suivre(donnees$), this.critere$]).pipe(
      map(([etat, c]) => {
        if (etat.statut !== 'pret') {
          return etat;
        }
        const q = c.q.trim().toLowerCase();
        const liste = etat.donnee.campagnes.filter((k) => (!c.statut || k.statut === c.statut) && (!q || k.nom.toLowerCase().includes(q)));
        const prospects = new Map(etat.donnee.stats.parCampagneSource.map((p) => [p.campagneId, p.total]));
        return { statut: 'pret', donnee: { liste, total: etat.donnee.campagnes.length, prospects } } as Etat<{ liste: Campagne[]; total: number; prospects: Map<string, number> }>;
      }),
    );
  }
}
