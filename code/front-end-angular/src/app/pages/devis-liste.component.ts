import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, forkJoin, map, shareReplay, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { DateFrPipe, MontantPipe } from '../core/format';
import { Devis, Page } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';
import { PaginationComponent } from '../shared/pagination.component';
import { StatutComponent } from '../shared/statut.component';

const TAILLE = 20;

/** Réservé aux rôles qui lisent les devis (garde de route). Filtre par statut exécuté par le serveur. */
@Component({
  selector: 'app-devis-liste',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, RouterLink, EnteteComponent, EtatComponent, StatutComponent, PaginationComponent, MontantPipe, DateFrPipe],
  template: `
    <app-entete titre="Devis" [miettes]="[{ libelle: 'Accueil', lien: '/accueil' }, { libelle: 'Devis' }]"></app-entete>
    <section class="carte">
      <div class="pastilles" role="group" aria-label="Statut">
        <button type="button" class="pastille" *ngFor="let s of statuts" [class.active]="statut === s.valeur" [attr.aria-pressed]="statut === s.valeur" (click)="filtrer(s.valeur)">{{ s.libelle }}</button>
      </div>
      <ng-container *ngIf="vue$ | async as etat">
        <app-etat [etat]="etat"></app-etat>
        <ng-container *ngIf="etat.statut === 'pret'">
          <div class="defile" *ngIf="etat.donnee.page.contenu.length; else vide">
            <table class="t">
              <thead><tr><th scope="col">Référence</th><th scope="col">Client</th><th scope="col">Date</th><th scope="col">Statut</th><th scope="col">Campagne</th><th scope="col" class="nombre">Montant TTC</th></tr></thead>
              <tbody>
                <tr *ngFor="let d of etat.donnee.page.contenu">
                  <td><a class="lien" [routerLink]="['/devis', d.id]">{{ d.reference }}</a></td>
                  <td><a class="lien" [routerLink]="['/clients', d.clientId]">{{ d.clientNom }}</a></td>
                  <td>{{ d.date | dateFr }}</td>
                  <td><app-statut genre="devis" [valeur]="d.statut"></app-statut></td>
                  <td><a *ngIf="d.campagneId && etat.donnee.campagnes.get(d.campagneId) as nom; else sans" [routerLink]="['/campagnes', d.campagneId]">{{ nom }}</a><ng-template #sans>—</ng-template></td>
                  <td class="nombre">{{ d.totalTTC | montant }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #vide><p class="discret">Aucun devis avec ce statut.</p></ng-template>
          <app-pagination [page]="etat.donnee.page.page" [taille]="taille" [total]="etat.donnee.page.total" (aller)="aller($event)"></app-pagination>
        </ng-container>
      </ng-container>
    </section>
  `,
  styles: [`:host { display: flex; flex-direction: column; gap: 22px; }`],
})
export class DevisListeComponent {
  readonly taille = TAILLE;
  readonly statuts = [
    { valeur: '', libelle: 'Tous' }, { valeur: 'BROUILLON', libelle: 'Brouillons' }, { valeur: 'ENVOYE', libelle: 'Envoyés' },
    { valeur: 'ACCEPTE', libelle: 'Acceptés' }, { valeur: 'REFUSE', libelle: 'Refusés' }, { valeur: 'EXPIRE', libelle: 'Expirés' },
    { valeur: 'ANNULE', libelle: 'Annulés' },
  ];
  statut = '';
  private readonly demande$ = new BehaviorSubject({ statut: '', page: 0 });
  readonly vue$: Observable<Etat<{ page: Page<Devis>; campagnes: Map<string, string> }>>;

  constructor(api: ApiService) {
    const campagnes$ = api.campagnes().pipe(map((l) => new Map(l.map((c) => [c.id, c.nom]))), shareReplay(1));
    this.vue$ = this.demande$.pipe(
      switchMap((d) => suivre(forkJoin({ page: api.devis({ ...d, taille: TAILLE }), campagnes: campagnes$ }))),
    );
  }

  filtrer(statut: string): void {
    this.statut = statut;
    this.demande$.next({ statut, page: 0 });
  }

  aller(page: number): void {
    this.demande$.next({ statut: this.statut, page });
  }
}
