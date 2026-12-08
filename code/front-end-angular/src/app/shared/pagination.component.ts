import { NgIf } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

/** « 21–40 sur 57 » avec Précédent / Suivant. La page est comptée à partir de 0, comme l'API. */
@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [NgIf],
  template: `
    <div class="pagination" *ngIf="total > 0">
      <span class="discret">{{ debut }}–{{ fin }} sur {{ total }}</span>
      <div class="boutons" *ngIf="total > taille">
        <button type="button" class="bouton" [disabled]="page === 0" (click)="aller.emit(page - 1)">Précédent</button>
        <button type="button" class="bouton" [disabled]="fin >= total" (click)="aller.emit(page + 1)">Suivant</button>
      </div>
    </div>
  `,
  styles: [`
    .pagination { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
    .boutons { display: flex; gap: 8px; }
  `],
})
export class PaginationComponent {
  @Input() page = 0;
  @Input() taille = 20;
  @Input() total = 0;
  @Output() aller = new EventEmitter<number>();

  get debut(): number { return this.page * this.taille + 1; }
  get fin(): number { return Math.min((this.page + 1) * this.taille, this.total); }
}
