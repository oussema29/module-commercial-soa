import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ErreursService } from './erreurs.service';

/**
 * Ajoute le jeton à chaque appel. 401 (jeton absent ou expiré) : retour à la connexion.
 * 403, 5xx et absence de réseau : bandeau clair. 404 et 409 sont laissés à l'écran qui a fait l'appel.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const erreurs = inject(ErreursService);
  const session = auth.session;
  const estLogin = req.url.endsWith('/login');
  const requete = session && !estLogin ? req.clone({ setHeaders: { Authorization: `Bearer ${session.jeton}` } }) : req;

  return next(requete).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401 && !estLogin) {
        auth.deconnecter('expiree');
      } else if (e.status === 403 || e.status === 0 || e.status >= 500) {
        erreurs.signaler(e.status, e.error?.message);
      }
      return throwError(() => e);
    }),
  );
};
