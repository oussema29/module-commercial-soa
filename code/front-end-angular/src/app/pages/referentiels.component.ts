import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { Observable, forkJoin, map, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { droitsDe } from '../core/droits';
import { LIBELLES, MontantPipe } from '../core/format';
import { Canal, Categorie, Produit, Taxe } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';

/** Catégories, produits, taxes, canaux : chacun affiché seulement si le rôle le lit. Lecture seule. */
@Component({
  selector: 'app-referentiels',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, EnteteComponent, EtatComponent, MontantPipe],
  template: `
    <app-entete titre="Référentiels" [miettes]="miettes"></app-entete>
    <div class="grille">
      <section class="carte" *ngIf="categories$ | async as etat">
        <h2>Catégories de clients</h2>
        <app-etat [etat]="etat"></app-etat>
        <ng-container *ngIf="etat.statut === 'pret'">
          <div class="ligne" *ngFor="let c of etat.donnee"><strong>{{ c.nom }}</strong><span class="discret">{{ c.description }}</span></div>
          <p class="discret" *ngIf="!etat.donnee.length">Aucune catégorie.</p>
        </ng-container>
      </section>

      <section class="carte" *ngIf="produits$ | async as etat">
        <h2>Produits</h2>
        <app-etat [etat]="etat"></app-etat>
        <ng-container *ngIf="etat.statut === 'pret'">
          <div class="ligne" *ngFor="let p of etat.donnee.produits">
            <strong>{{ p.nom }}</strong>
            <span>{{ p.prix | montant }} HT<ng-container *ngIf="etat.donnee.taux.get(p.taxeId) as t"> · TVA {{ t }} %</ng-container></span>
          </div>
          <p class="discret" *ngIf="!etat.donnee.produits.length">Aucun produit.</p>
        </ng-container>
      </section>

      <section class="carte" *ngIf="taxes$ | async as etat">
        <h2>Taxes</h2>
        <app-etat [etat]="etat"></app-etat>
        <ng-container *ngIf="etat.statut === 'pret'">
          <div class="ligne" *ngFor="let t of etat.donnee"><strong>{{ t.tauxTVA }} %</strong><span class="discret">{{ t.description }}</span></div>
          <p class="discret" *ngIf="!etat.donnee.length">Aucune taxe.</p>
        </ng-container>
      </section>

      <section class="carte" *ngIf="canaux$ | async as etat">
        <h2>Canaux publicitaires</h2>
        <app-etat [etat]="etat"></app-etat>
        <ng-container *ngIf="etat.statut === 'pret'">
          <div class="ligne" *ngFor="let c of etat.donnee"><strong>{{ c.nom }}</strong><span class="discret">{{ canal[c.type] ?? c.type }}</span></div>
          <p class="discret" *ngIf="!etat.donnee.length">Aucun canal.</p>
        </ng-container>
      </section>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 22px; }
    .ligne { display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-bottom: 1px solid var(--bord-leger); font-size: 13.5px; }
    .ligne:last-of-type { border-bottom: none; }
    .ligne > span { white-space: nowrap; text-align: right; }
  `],
})
export class ReferentielsComponent {
  readonly canal = LIBELLES.canal;
  readonly miettes: { libelle: string; lien?: string }[];
  readonly categories$: Observable<Etat<Categorie[]>>;
  readonly produits$: Observable<Etat<{ produits: Produit[]; taux: Map<string, number> }>>;
  readonly taxes$: Observable<Etat<Taxe[]>> | null;
  readonly canaux$: Observable<Etat<Canal[]>> | null;

  constructor(api: ApiService, auth: AuthService) {
    const droits = droitsDe(auth.role);
    this.miettes = [
      { libelle: 'Accueil', lien: '/accueil' },
      { libelle: auth.role === 'ADMIN' ? 'Référentiels (configurés par vous)' : 'Référentiels' },
    ];
    this.categories$ = suivre(api.categories());
    // Le taux de TVA d'un produit n'est montré qu'aux rôles qui lisent les taxes
    this.produits$ = suivre(
      forkJoin({ produits: api.produits(), taxes: droits.taxes ? api.taxes() : of([] as Taxe[]) }).pipe(
        map((r) => ({ produits: r.produits, taux: new Map(r.taxes.map((t) => [t.id, t.tauxTVA])) })),
      ),
    );
    this.taxes$ = droits.taxes ? suivre(api.taxes()) : null;
    this.canaux$ = droits.canaux ? suivre(api.canaux()) : null;
  }
}
