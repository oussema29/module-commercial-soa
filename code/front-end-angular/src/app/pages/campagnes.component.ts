import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../core/api.service';
import { DateFrPipe, LIBELLES } from '../core/format';
import { Campagne } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';
import { StatutComponent } from '../shared/statut.component';

@Component({
  selector: 'app-campagnes',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, EnteteComponent, EtatComponent, StatutComponent, DateFrPipe],
  template: `
    <app-entete titre="Campagnes" [miettes]="[{ libelle: 'Accueil', lien: '/accueil' }, { libelle: 'Campagnes' }]"></app-entete>
    <section class="carte" *ngIf="vue$ | async as etat">
      <app-etat [etat]="etat"></app-etat>
      <ng-container *ngIf="etat.statut === 'pret'">
        <div class="defile" *ngIf="etat.donnee.length; else vide">
          <table class="t">
            <thead><tr><th scope="col">Campagne</th><th scope="col">Objectif</th><th scope="col">Statut</th><th scope="col">Période</th></tr></thead>
            <tbody>
              <tr *ngFor="let c of etat.donnee">
                <td><strong>{{ c.nom }}</strong></td>
                <td>{{ objectifs[c.objectif] ?? c.objectif }}</td>
                <td><app-statut genre="campagne" [valeur]="c.statut"></app-statut></td>
                <td>{{ c.dateDebut | dateFr }} – {{ c.dateFin | dateFr }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #vide><p class="discret">Aucune campagne pour l'instant.</p></ng-template>
      </ng-container>
    </section>
  `,
  styles: [`:host { display: flex; flex-direction: column; gap: 22px; }`],
})
export class CampagnesComponent {
  readonly objectifs = LIBELLES.objectif;
  readonly vue$: Observable<Etat<Campagne[]>>;

  constructor(api: ApiService) {
    this.vue$ = suivre(api.campagnes());
  }
}
