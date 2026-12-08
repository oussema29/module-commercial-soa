import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BehaviorSubject, Observable, Subject, debounceTime, distinctUntilChanged, forkJoin, map, shareReplay, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { LIBELLES } from '../core/format';
import { Campagne, Categorie, Client, Page } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';
import { PaginationComponent } from '../shared/pagination.component';
import { StatutComponent } from '../shared/statut.component';

const TAILLE = 20;

interface Filtres {
  q: string;
  statut: string;
  type: string;
  categorieId: string;
  campagneSourceId: string;
  page: number;
}

/** Recherche et filtres exécutés par le serveur (GET /clients), page de 20. */
@Component({
  selector: 'app-clients',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, FormsModule, RouterLink, EnteteComponent, EtatComponent, StatutComponent, PaginationComponent],
  template: `
    <app-entete titre="Clients" [miettes]="[{ libelle: 'Accueil', lien: '/accueil' }, { libelle: 'Clients' }]"></app-entete>
    <section class="carte">
      <div class="filtres">
        <label class="recherche"><span class="visuellement-cache">Rechercher un client</span>
          <input class="champ" type="search" placeholder="Rechercher un nom ou un e-mail…" [ngModel]="f.q" (ngModelChange)="saisie$.next($event)">
        </label>
        <div class="pastilles" role="group" aria-label="Statut">
          <button type="button" class="pastille" *ngFor="let s of statuts" [class.active]="f.statut === s.valeur" [attr.aria-pressed]="f.statut === s.valeur" (click)="changer({ statut: s.valeur })">{{ s.libelle }}</button>
        </div>
      </div>
      <div class="filtres" *ngIf="listes$ | async as l">
        <label>Type
          <select class="champ" [ngModel]="f.type" (ngModelChange)="changer({ type: $event })">
            <option value="">Tous</option><option value="PARTICULIER">Particulier</option><option value="ENTREPRISE">Entreprise</option>
          </select>
        </label>
        <label>Catégorie
          <select class="champ" [ngModel]="f.categorieId" (ngModelChange)="changer({ categorieId: $event })">
            <option value="">Toutes</option>
            <option *ngFor="let c of l.categories" [value]="c.id">{{ c.nom }}</option>
          </select>
        </label>
        <label>Campagne d'origine
          <select class="champ" [ngModel]="f.campagneSourceId" (ngModelChange)="changer({ campagneSourceId: $event })">
            <option value="">Toutes</option>
            <option *ngFor="let c of l.campagnes" [value]="c.id">{{ c.nom }}</option>
          </select>
        </label>
      </div>

      <ng-container *ngIf="vue$ | async as etat">
        <app-etat [etat]="etat"></app-etat>
        <ng-container *ngIf="etat.statut === 'pret'">
          <div class="defile" *ngIf="etat.donnee.page.contenu.length; else vide">
            <table class="t">
              <thead><tr><th scope="col">Nom</th><th scope="col">Type</th><th scope="col">Statut</th><th scope="col">Catégorie</th><th scope="col">Campagne d'origine</th></tr></thead>
              <tbody>
                <tr *ngFor="let c of etat.donnee.page.contenu">
                  <td><a class="lien" [routerLink]="['/clients', c.id]">{{ c.nom }}</a><div class="discret">{{ c.email }}</div></td>
                  <td>{{ types[c.type] }}</td>
                  <td><app-statut genre="client" [valeur]="c.statut"></app-statut></td>
                  <td>{{ c.categorieId ? (etat.donnee.categories.get(c.categorieId) ?? '—') : '—' }}</td>
                  <td>{{ c.campagneSourceId ? (etat.donnee.campagnes.get(c.campagneSourceId) ?? '—') : '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #vide><p class="discret">Aucune fiche ne correspond à ces critères.</p></ng-template>
          <app-pagination [page]="etat.donnee.page.page" [taille]="taille" [total]="etat.donnee.page.total" (aller)="changer({ page: $event }, false)"></app-pagination>
          <div class="discret">Un client ne se supprime pas : il passe en Inactif.</div>
        </ng-container>
      </ng-container>
    </section>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 22px; }
    .filtres { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }
    .filtres label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 600; color: var(--texte-2); }
    .recherche { flex: 1 1 260px; }
    .recherche .champ { width: 100%; }
  `],
})
export class ClientsComponent {
  readonly taille = TAILLE;
  readonly types = LIBELLES.type;
  readonly statuts = [
    { valeur: '', libelle: 'Tous' }, { valeur: 'PROSPECT', libelle: 'Prospects' },
    { valeur: 'CLIENT', libelle: 'Clients' }, { valeur: 'INACTIF', libelle: 'Inactifs' },
  ];
  f: Filtres = { q: '', statut: '', type: '', categorieId: '', campagneSourceId: '', page: 0 };
  readonly saisie$ = new Subject<string>();
  private readonly filtres$ = new BehaviorSubject<Filtres>(this.f);
  readonly listes$: Observable<{ categories: Categorie[]; campagnes: Campagne[] }>;
  readonly vue$: Observable<Etat<{ page: Page<Client>; categories: Map<string, string>; campagnes: Map<string, string> }>>;

  constructor(api: ApiService) {
    this.listes$ = forkJoin({ categories: api.categories(), campagnes: api.campagnes() }).pipe(shareReplay(1));
    const noms$ = this.listes$.pipe(map((l) => ({
      categories: new Map(l.categories.map((c) => [c.id, c.nom])),
      campagnes: new Map(l.campagnes.map((c) => [c.id, c.nom])),
    })));
    this.vue$ = this.filtres$.pipe(
      switchMap((f) => suivre(forkJoin({ page: api.clients({ ...f, taille: TAILLE }), noms: noms$ }).pipe(
        map((r) => ({ page: r.page, ...r.noms })),
      ))),
    );
    // La recherche texte attend une courte pause de frappe avant d'interroger le serveur
    this.saisie$.pipe(debounceTime(300), distinctUntilChanged()).subscribe((q) => this.changer({ q }));
  }

  /** Un nouveau filtre ramène à la première page ; un changement de page garde les filtres. */
  changer(modif: Partial<Filtres>, retourDebut = true): void {
    this.f = { ...this.f, ...modif, ...(retourDebut ? { page: 0 } : {}) };
    this.filtres$.next(this.f);
  }
}
