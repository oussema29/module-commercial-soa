import { NgFor } from '@angular/common';
import { Component, Input } from '@angular/core';

export interface Barre {
  libelle: string;
  valeur: number;
  couleur: string;
}

/** Barres horizontales : la longueur est proportionnelle au total ; le nombre exact est toujours écrit. */
@Component({
  selector: 'app-barres',
  standalone: true,
  imports: [NgFor],
  template: `
    <div class="barre" *ngFor="let b of barres">
      <div class="ligne"><span>{{ b.libelle }}</span><strong>{{ b.valeur }}</strong></div>
      <div class="piste" aria-hidden="true"><div class="plein" [style.width.%]="largeur(b.valeur)" [style.background]="b.couleur"></div></div>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 12px; }
    .ligne { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 5px; }
    .piste { height: 8px; background: var(--bord-leger); border-radius: 4px; }
    .plein { height: 8px; border-radius: 4px; min-width: 2px; }
  `],
})
export class BarresComponent {
  @Input() barres: Barre[] = [];

  largeur(v: number): number {
    const total = this.barres.reduce((s, b) => s + b.valeur, 0);
    return total ? Math.round((v * 100) / total) : 0;
  }
}

export const COULEURS = { vert: '#0f766e', bleu: '#2b59c3', brique: '#c2410c', ambre: '#c27a0e', gris: '#9aa3b2' };
