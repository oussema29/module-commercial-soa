import { Observable } from 'rxjs';

/**
 * Enregistre un PDF reçu de l'API. On passe par HttpClient (et l'intercepteur, qui ajoute le jeton) :
 * un simple lien <a href> n'enverrait pas l'en-tête Authorization et recevrait 401.
 */
export function telecharger(pdf$: Observable<Blob>, nomFichier: string, fin: (erreur: boolean) => void): void {
  pdf$.subscribe({
    next: (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = nomFichier;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      fin(false);
    },
    error: () => fin(true),
  });
}
