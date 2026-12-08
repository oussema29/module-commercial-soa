import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin, map, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Droits, droitsDe } from '../core/droits';
import { DateFrPipe, LIBELLES, MontantPipe } from '../core/format';
import { Campagne, Client, Contact, Devis, Interaction } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';
import { StatutComponent } from '../shared/statut.component';

interface Vue {
  client: Client;
  categorie: string;
  campagne: Campagne | null;
  contacts: Contact[];
  interactions: Interaction[];
  devis: Devis[];
  totalAccepte: number;
}

/**
 * Fiche client. Contacts et interactions : seulement pour les rôles qui les lisent (pas le MARKETING).
 * Devis du client, les acceptés en avant avec leur total HT : seulement pour les rôles qui lisent les devis.
 */
@Component({
  selector: 'app-fiche-client',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, RouterLink, EnteteComponent, EtatComponent, StatutComponent, MontantPipe, DateFrPipe],
  template: `
    <ng-container *ngIf="vue$ | async as etat">
      <app-entete [titre]="etat.statut === 'pret' ? etat.donnee.client.nom : 'Fiche client'"
                  [miettes]="[{ libelle: 'Clients', lien: '/clients' }, { libelle: 'Fiche client' }]"></app-entete>
      <app-etat [etat]="etat"></app-etat>
      <ng-container *ngIf="etat.statut === 'pret'">
        <section class="carte infos">
          <div><div class="cle">Type</div><div class="val">{{ types[etat.donnee.client.type] }}</div></div>
          <div><div class="cle">Statut</div><div class="val"><app-statut genre="client" [valeur]="etat.donnee.client.statut"></app-statut></div></div>
          <div><div class="cle">E-mail</div><div class="val">{{ etat.donnee.client.email }}</div></div>
          <div><div class="cle">Téléphone</div><div class="val">{{ etat.donnee.client.telephone || '—' }}</div></div>
          <div><div class="cle">Adresse</div><div class="val">{{ etat.donnee.client.adresse || '—' }}</div></div>
          <div><div class="cle">Catégorie</div><div class="val">{{ etat.donnee.categorie }}</div></div>
          <div><div class="cle">Campagne d'origine</div><div class="val">
            <a *ngIf="etat.donnee.campagne as k; else aucune" [routerLink]="['/campagnes', k.id]">{{ k.nom }}</a>
            <ng-template #aucune>—</ng-template>
          </div></div>
          <div><div class="cle">Fiche créée le</div><div class="val">{{ etat.donnee.client.createdAt | dateFr }}</div></div>
        </section>

        <div class="grille" *ngIf="droits.contacts">
          <section class="carte">
            <h2>Contacts</h2>
            <div class="bloc" *ngFor="let c of etat.donnee.contacts">
              <strong>{{ c.prenom ? c.prenom + ' ' : '' }}{{ c.nom }}</strong>
              <div class="discret">{{ [c.fonction, c.email, c.telephone].filter(estRempli).join(' · ') }}</div>
            </div>
            <p class="discret" *ngIf="!etat.donnee.contacts.length">Aucun contact enregistré.</p>
          </section>
          <section class="carte">
            <h2>Interactions</h2>
            <div class="interaction" *ngFor="let i of etat.donnee.interactions">
              <span class="discret date">{{ i.date | dateFr }}</span>
              <div><strong>{{ libInteraction[i.type] ?? i.type }}</strong><div class="texte">{{ i.description }}</div></div>
            </div>
            <p class="discret" *ngIf="!etat.donnee.interactions.length">Aucune interaction enregistrée.</p>
          </section>
        </div>

        <section class="carte" *ngIf="droits.devis">
          <div class="titre-ligne">
            <h2>Devis du client</h2>
            <span class="total">Total accepté : {{ etat.donnee.totalAccepte | montant }} HT</span>
          </div>
          <div class="defile" *ngIf="etat.donnee.devis.length; else sansDevis">
            <table class="t">
              <thead><tr><th scope="col">Référence</th><th scope="col">Date</th><th scope="col">Statut</th><th scope="col" class="nombre">Montant HT</th><th scope="col" class="nombre">Montant TTC</th></tr></thead>
              <tbody>
                <tr *ngFor="let d of etat.donnee.devis" [class.accepte]="d.statut === 'ACCEPTE'">
                  <td><a class="lien" [routerLink]="['/devis', d.id]">{{ d.reference }}</a></td>
                  <td>{{ d.date | dateFr }}</td>
                  <td><app-statut genre="devis" [valeur]="d.statut"></app-statut></td>
                  <td class="nombre">{{ d.totalHT | montant }}</td>
                  <td class="nombre">{{ d.totalTTC | montant }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #sansDevis><p class="discret">Aucun devis pour ce client.</p></ng-template>
        </section>
      </ng-container>
    </ng-container>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 22px; }
    .infos { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 16px; }
    .cle { font-size: 12px; color: var(--discret); }
    .val { font-size: 14.5px; font-weight: 500; margin-top: 3px; word-break: break-word; }
    .bloc { border: 1px solid var(--bord-leger); border-radius: 8px; padding: 10px 12px; }
    .interaction { display: flex; gap: 12px; }
    .date { width: 82px; flex: none; padding-top: 2px; }
    .texte { font-size: 13px; color: var(--texte-2); }
    .titre-ligne { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 8px; }
    .total { font-size: 14px; font-weight: 600; color: var(--sarcelle-fonce); }
    tr.accepte td { background: #f3fbf9; }
    tr.accepte td.nombre:nth-of-type(4) { font-weight: 700; color: var(--sarcelle-fonce); }
  `],
})
export class FicheClientComponent implements OnChanges {
  /** Paramètre de route :id (withComponentInputBinding). */
  @Input() id!: string;
  readonly types = LIBELLES.type;
  readonly libInteraction = LIBELLES.interaction;
  readonly droits: Droits;
  vue$!: Observable<Etat<Vue>>;

  constructor(private api: ApiService, auth: AuthService) {
    this.droits = droitsDe(auth.role);
  }

  estRempli(v: string | null): boolean {
    return !!v;
  }

  ngOnChanges(): void {
    const api = this.api;
    this.vue$ = suivre(
      forkJoin({
        client: api.client(this.id),
        categories: api.categories(),
        campagnes: api.campagnes(),
        contacts: this.droits.contacts ? api.contacts(this.id) : of([] as Contact[]),
        interactions: this.droits.contacts ? api.interactions(this.id) : of([] as Interaction[]),
        devis: this.droits.devis ? api.tousLesDevis({ clientId: this.id }) : of([] as Devis[]),
      }).pipe(
        map((r) => ({
          client: r.client,
          categorie: r.categories.find((c) => c.id === r.client.categorieId)?.nom ?? 'Sans catégorie',
          campagne: r.campagnes.find((k) => k.id === r.client.campagneSourceId) ?? null,
          contacts: r.contacts,
          interactions: [...r.interactions].sort((a, b) => b.date.localeCompare(a.date)),
          // Acceptés en premier, puis les plus récents
          devis: [...r.devis].sort((a, b) => Number(b.statut === 'ACCEPTE') - Number(a.statut === 'ACCEPTE') || b.date.localeCompare(a.date)),
          totalAccepte: r.devis.filter((d) => d.statut === 'ACCEPTE').reduce((s, d) => s + d.totalHT, 0),
        })),
      ),
    );
  }
}
