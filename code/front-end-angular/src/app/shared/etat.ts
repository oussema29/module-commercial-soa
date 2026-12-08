import { NgIf } from '@angular/common';
import { Component, Input } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, of, startWith } from 'rxjs';

/** État d'un chargement : en cours, prêt (avec la donnée) ou en erreur. Jamais de donnée inventée. */
export type Etat<T> =
  | { statut: 'chargement' }
  | { statut: 'pret'; donnee: T }
  | { statut: 'erreur'; code: number; message: string };

export function suivre<T>(source: Observable<T>): Observable<Etat<T>> {
  return source.pipe(
    map((donnee) => ({ statut: 'pret', donnee }) as Etat<T>),
    catchError((e: HttpErrorResponse) => of({ statut: 'erreur', code: e.status, message: messageErreur(e) } as Etat<T>)),
    startWith({ statut: 'chargement' } as Etat<T>),
  );
}

export function messageErreur(e: HttpErrorResponse): string {
  if (e.status === 404) {
    return "Cet élément n'existe pas (ou plus).";
  }
  if (e.status === 403) {
    return 'Votre rôle ne permet pas de consulter cette information.';
  }
  if (e.status === 0) {
    return 'Le serveur ne répond pas.';
  }
  if (e.status >= 500) {
    return 'Service momentanément indisponible.';
  }
  return e.error?.message || `Erreur ${e.status}.`;
}

/** Affichage commun d'un état non prêt : <app-etat [etat]="etat"></app-etat> */
@Component({
  selector: 'app-etat',
  standalone: true,
  imports: [NgIf],
  template: `
    <div *ngIf="etat?.statut === 'chargement'" class="discret" role="status">Chargement…</div>
    <div *ngIf="etat?.statut === 'erreur'" class="erreur" role="alert">{{ $any(etat).message }}</div>
  `,
  styles: [`.erreur { background: var(--brique-pale); color: var(--brique); border-radius: 8px; padding: 10px 12px; font-size: 13px; }`],
})
export class EtatComponent {
  @Input() etat: Etat<unknown> | null = null;
}
