import { AsyncPipe, NgFor, NgIf } from '@angular/common';
import { Component, Input, OnChanges } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin, map } from 'rxjs';
import { ApiService } from '../core/api.service';
import { DateFrPipe, MontantPipe } from '../core/format';
import { Campagne, Devis } from '../core/models';
import { EnteteComponent } from '../shared/entete.component';
import { Etat, EtatComponent, suivre } from '../shared/etat';
import { StatutComponent } from '../shared/statut.component';
import { telecharger } from '../shared/telechargement';

/** Fiche devis (rôles qui lisent les devis, garde de route) : lignes, totaux, PDF. */
@Component({
  selector: 'app-fiche-devis',
  standalone: true,
  imports: [NgFor, NgIf, AsyncPipe, RouterLink, EnteteComponent, EtatComponent, StatutComponent, MontantPipe, DateFrPipe],
  template: `
    <ng-container *ngIf="vue$ | async as etat">
      <app-entete [titre]="etat.statut === 'pret' ? etat.donnee.devis.reference : 'Devis'"
                  [miettes]="etat.statut === 'pret'
                    ? [{ libelle: 'Devis', lien: '/devis' }, { libelle: etat.donnee.devis.clientNom, lien: '/clients/' + etat.donnee.devis.clientId }, { libelle: etat.donnee.devis.reference }]
                    : [{ libelle: 'Devis', lien: '/devis' }]"></app-entete>
      <app-etat [etat]="etat"></app-etat>
      <ng-container *ngIf="etat.statut === 'pret'">
        <section class="carte entete-devis">
          <div class="infos">
            <div><div class="cle">Client</div><a class="val lien" [routerLink]="['/clients', etat.donnee.devis.clientId]">{{ etat.donnee.devis.clientNom }}</a>
              <div class="discret">{{ etat.donnee.devis.clientEmail }}</div></div>
            <div><div class="cle">Statut</div><div class="val"><app-statut genre="devis" [valeur]="etat.donnee.devis.statut"></app-statut></div></div>
            <div><div class="cle">Date · validité</div><div class="val">{{ etat.donnee.devis.date | dateFr }} · {{ etat.donnee.devis.dateValidite | dateFr }}</div></div>
            <div><div class="cle">Campagne liée</div><div class="val">
              <a *ngIf="etat.donnee.campagne as k; else aucune" [routerLink]="['/campagnes', k.id]">{{ k.nom }}</a>
              <ng-template #aucune>—</ng-template>
            </div></div>
            <div *ngIf="etat.donnee.devis.repondueLe"><div class="cle">Réponse du client</div><div class="val">{{ etat.donnee.devis.repondueLe | dateFr }}</div></div>
          </div>
          <div class="pdf">
            <button type="button" class="bouton" (click)="pdf(etat.donnee.devis)" [disabled]="enCours">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"></path></svg>
              {{ enCours ? 'Préparation…' : 'Télécharger le PDF' }}
            </button>
            <span class="discret" *ngIf="erreurPdf" role="alert">Le PDF n'a pas pu être généré.</span>
          </div>
        </section>

        <section class="carte">
          <h2>Lignes</h2>
          <div class="defile" *ngIf="etat.donnee.devis.lignes.length; else vide">
            <table class="t">
              <thead><tr><th scope="col">Produit</th><th scope="col" class="nombre">Quantité</th><th scope="col" class="nombre">Prix unitaire HT</th><th scope="col" class="nombre">TVA</th><th scope="col" class="nombre">Remise</th><th scope="col" class="nombre">Total HT</th></tr></thead>
              <tbody>
                <tr *ngFor="let l of etat.donnee.devis.lignes">
                  <td>{{ l.designation }}</td>
                  <td class="nombre">{{ l.quantite }}</td>
                  <td class="nombre">{{ l.prixUnitaire | montant }}</td>
                  <td class="nombre">{{ l.tauxTVA }} %</td>
                  <td class="nombre">{{ l.remise ? l.remise + ' %' : '—' }}</td>
                  <td class="nombre">{{ l.totalLigneHT | montant }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <ng-template #vide><p class="discret">Ce devis n'a pas encore de ligne.</p></ng-template>
          <div class="totaux">
            <div *ngIf="etat.donnee.devis.remiseGlobale"><span>Remise globale</span><span>{{ etat.donnee.devis.remiseGlobale }} %</span></div>
            <div><span>Total HT</span><span>{{ etat.donnee.devis.totalHT | montant }}</span></div>
            <div><span>TVA</span><span>{{ etat.donnee.devis.totalTVA | montant }}</span></div>
            <div class="ttc"><span>Total TTC</span><span>{{ etat.donnee.devis.totalTTC | montant }}</span></div>
          </div>
        </section>
      </ng-container>
    </ng-container>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 22px; }
    .entete-devis { flex-direction: row; flex-wrap: wrap; gap: 20px; align-items: flex-start; }
    .infos { flex: 1 1 520px; display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 16px; }
    .cle { font-size: 12px; color: var(--discret); }
    .val { display: block; font-size: 14.5px; font-weight: 500; margin-top: 3px; }
    .pdf { display: flex; flex-direction: column; gap: 6px; align-items: flex-end; }
    .totaux { align-self: flex-end; width: min(100%, 340px); display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
    .totaux div { display: flex; justify-content: space-between; gap: 16px; }
    .ttc { border-top: 1px solid var(--bord); padding-top: 8px; font-weight: 700; font-size: 15px; }
  `],
})
export class FicheDevisComponent implements OnChanges {
  @Input() id!: string;
  vue$!: Observable<Etat<{ devis: Devis; campagne: Campagne | null }>>;
  enCours = false;
  erreurPdf = false;

  constructor(private api: ApiService) {}

  ngOnChanges(): void {
    this.vue$ = suivre(forkJoin({ devis: this.api.unDevis(this.id), campagnes: this.api.campagnes() }).pipe(
      map((r) => ({ devis: r.devis, campagne: r.campagnes.find((k) => k.id === r.devis.campagneId) ?? null })),
    ));
  }

  pdf(d: Devis): void {
    this.enCours = true;
    this.erreurPdf = false;
    telecharger(this.api.pdf(`/devis/${d.id}/pdf`), `${d.reference}.pdf`, (erreur) => {
      this.enCours = false;
      this.erreurPdf = erreur;
    });
  }
}
