import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

/** Bandeau d'erreur global : 403, 503, réseau. Il s'efface au changement de page. */
@Injectable({ providedIn: 'root' })
export class ErreursService {
  private readonly message$ = new BehaviorSubject<string | null>(null);
  readonly message = this.message$.asObservable();

  signaler(statut: number, detail?: string): void {
    let texte: string;
    if (statut === 403) {
      texte = "Votre rôle ne permet pas de consulter cette information.";
    } else if (statut === 503 || statut === 502 || statut === 504) {
      texte = 'Un service est momentanément indisponible. Réessayez dans un instant.';
    } else if (statut === 0) {
      texte = 'Le serveur ne répond pas. Vérifiez que la passerelle est démarrée.';
    } else {
      texte = detail || `Erreur inattendue (${statut}).`;
    }
    this.message$.next(texte);
  }

  effacer(): void {
    this.message$.next(null);
  }
}
