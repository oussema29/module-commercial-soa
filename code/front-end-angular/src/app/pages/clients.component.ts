import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { ApiService } from '../core/api.service';
import { LIBELLES } from '../core/format';
import { Client, Page } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';
import { StatutComponent } from '../shared/statut.component';

interface Vue {
  page: Page<Client>;
  categories: Map<string, string>;
  campagnes: Map<string, string>;
}

@Component({
  selector: 'app-clients',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, EnteteComponent, EtatComponent, StatutComponent],
  template: `
    <app-entete titre="Clients" [miettes]="[{ libelle: 'Accueil', lien: '/accueil' }, { libelle: 'Clients' }]"></app-entete>
    <section class="carte" *ngIf="vue$ | async as etat">
      <app-etat [etat]="etat"></app-etat>
      <ng-container *ngIf="etat.statut === 'pret'">
        <div class="defile" *ngIf="etat.donnee.page.contenu.length; else vide">
          <table class="t">
            <thead><tr><th scope="col">Nom</th><th scope="col">Type</th><th scope="col">Statut</th><th scope="col">Catégorie</th><th scope="col">Campagne d'origine</th></tr></thead>
            <tbody>
              <tr *ngFor="let c of etat.donnee.page.contenu">
                <td><strong>{{ c.nom }}</strong><div class="discret">{{ c.email }}</div></td>
                <td>{{ types[c.type] }}</td>
                <td><app-statut genre="client" [valeur]="c.statut"></app-statut></td>
                <td>{{ c.categorieId ? (etat.donnee.categories.get(c.categorieId) ?? '—') : '—' }}</td>
                <td>{{ c.campagneSourceId ? (etat.donnee.campagnes.get(c.campagneSourceId) ?? '—') : '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #vide><p class="discret">Aucune fiche client pour l'instant.</p></ng-template>
        <div class="discret">{{ etat.donnee.page.contenu.length }} sur {{ etat.donnee.page.total }} fiches · un client ne se supprime pas, il passe en Inactif</div>
      </ng-container>
    </section>
  `,
  styles: [`:host { display: flex; flex-direction: column; gap: 22px; }`],
})
export class ClientsComponent {
  readonly types = LIBELLES.type;
  readonly vue$: Observable<Etat<Vue>>;

  constructor(api: ApiService) {
    this.vue$ = suivre(
      forkJoin({ page: api.clients({ taille: 20 }), categories: api.categories(), campagnes: api.campagnes() }).pipe(
        map((r) => ({
          page: r.page,
          categories: new Map(r.categories.map((c) => [c.id, c.nom])),
          campagnes: new Map(r.campagnes.map((c) => [c.id, c.nom])),
        })),
      ),
    );
  }
}
