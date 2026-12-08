import { Component, Input } from '@angular/core';
import { LIBELLES } from '../core/format';

const COULEURS: Record<string, Record<string, string>> = {
  client: { PROSPECT: 'bleu', CLIENT: 'vert', INACTIF: 'neutre' },
  devis: { BROUILLON: 'neutre', ENVOYE: 'bleu', ACCEPTE: 'vert', REFUSE: 'brique', EXPIRE: 'neutre', ANNULE: 'neutre' },
  campagne: { BROUILLON: 'neutre', ACTIVE: 'vert', SUSPENDUE: 'ambre', TERMINEE: 'ardoise' },
};

/** Puce de statut en français : <app-statut genre="devis" [valeur]="d.statut"></app-statut> */
@Component({
  selector: 'app-statut',
  standalone: true,
  template: `<span class="puce" [class]="'puce puce-' + couleur">{{ libelle }}</span>`,
})
export class StatutComponent {
  @Input({ required: true }) genre!: 'client' | 'devis' | 'campagne';
  @Input({ required: true }) valeur!: string;

  get libelle(): string {
    return (LIBELLES[this.genre] as Record<string, string>)[this.valeur] ?? this.valeur;
  }

  get couleur(): string {
    return COULEURS[this.genre][this.valeur] ?? 'neutre';
  }
}
