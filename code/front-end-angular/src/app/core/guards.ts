import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';

/** Page réservée aux personnes connectées ; données de route `roles` facultatives pour restreindre à certains rôles. */
export const connecteGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const role = auth.role;
  if (!role) {
    return router.createUrlTree(['/connexion']);
  }
  const roles = route.data['roles'] as Role[] | undefined;
  if (roles && !roles.includes(role)) {
    return router.createUrlTree(['/accueil']);
  }
  return true;
};

/** La page de connexion renvoie à l'accueil si une session est déjà ouverte. */
export const deconnecteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.role ? inject(Router).createUrlTree(['/accueil']) : true;
};
