import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { ApiService } from '../core/api.service';
import { DateFrPipe, MontantPipe } from '../core/format';
import { Devis, Page } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';
import { StatutComponent } from '../shared/statut.component';

/** Réservé aux rôles qui lisent les devis (garde de route). */
@Component({
  selector: 'app-devis-liste',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, EnteteComponent, EtatComponent, StatutComponent, MontantPipe, DateFrPipe],
  template: `
    <app-entete titre="Devis" [miettes]="[{ libelle: 'Accueil', lien: '/accueil' }, { libelle: 'Devis' }]"></app-entete>
    <section class="carte" *ngIf="vue$ | async as etat">
      <app-etat [etat]="etat"></app-etat>
      <ng-container *ngIf="etat.statut === 'pret'">
        <div class="defile" *ngIf="etat.donnee.page.contenu.length; else vide">
          <table class="t">
            <thead><tr><th scope="col">Référence</th><th scope="col">Client</th><th scope="col">Date</th><th scope="col">Statut</th><th scope="col">Campagne</th><th scope="col" class="nombre">Montant TTC</th></tr></thead>
            <tbody>
              <tr *ngFor="let d of etat.donnee.page.contenu">
                <td><strong>{{ d.reference }}</strong></td>
                <td>{{ d.clientNom }}</td>
                <td>{{ d.date | dateFr }}</td>
                <td><app-statut genre="devis" [valeur]="d.statut"></app-statut></td>
                <td>{{ d.campagneId ? (etat.donnee.campagnes.get(d.campagneId) ?? '—') : '—' }}</td>
                <td class="nombre">{{ d.totalTTC | montant }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ng-template #vide><p class="discret">Aucun devis pour l'instant.</p></ng-template>
        <div class="discret">{{ etat.donnee.page.contenu.length }} sur {{ etat.donnee.page.total }} devis</div>
      </ng-container>
    </section>
  `,
  styles: [`:host { display: flex; flex-direction: column; gap: 22px; }`],
})
export class DevisListeComponent {
  readonly vue$: Observable<Etat<{ page: Page<Devis>; campagnes: Map<string, string> }>>;

  constructor(api: ApiService) {
    this.vue$ = suivre(
      forkJoin({ page: api.devis({ taille: 20 }), campagnes: api.campagnes() }).pipe(
        map((r) => ({ page: r.page, campagnes: new Map(r.campagnes.map((c) => [c.id, c.nom])) })),
      ),
    );
  }
}
