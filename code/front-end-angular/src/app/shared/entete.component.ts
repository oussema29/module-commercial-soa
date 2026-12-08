import { NgFor, NgIf } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { LIBELLE_ROLE } from '../core/droits';

export interface Miette {
  libelle: string;
  lien?: string;
}

/** Titre de page avec fil d'Ariane et rappel du rôle. */
@Component({
  selector: 'app-entete',
  standalone: true,
  imports: [NgFor, NgIf, RouterLink],
  template: `
    <header>
      <div>
        <nav class="ariane" aria-label="Fil d'Ariane">
          <ng-container *ngFor="let m of miettes; let dernier = last">
            <a *ngIf="m.lien; else texte" [routerLink]="m.lien">{{ m.libelle }}</a>
            <ng-template #texte><span>{{ m.libelle }}</span></ng-template>
            <span *ngIf="!dernier" aria-hidden="true"> › </span>
          </ng-container>
        </nav>
        <h1>{{ titre }}</h1>
      </div>
      <div class="badges">
        <span class="puce puce-vert">Version consultation</span>
        <span class="puce puce-ardoise">{{ role }}</span>
      </div>
    </header>
  `,
  styles: [`
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
    .ariane { font-size: 12.5px; color: var(--discret); }
    .ariane a { color: var(--discret); }
    h1 { margin-top: 4px; font-family: var(--titre); font-size: 28px; font-weight: 700; }
    .badges { display: flex; gap: 8px; flex-wrap: wrap; }
    .badges .puce { padding: 6px 10px; }
  `],
})
export class EnteteComponent {
  @Input({ required: true }) titre!: string;
  @Input() miettes: Miette[] = [];
  readonly role: string;

  constructor(auth: AuthService) {
    this.role = auth.role ? LIBELLE_ROLE[auth.role] : '';
  }
}
