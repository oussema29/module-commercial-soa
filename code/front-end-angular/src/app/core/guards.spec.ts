import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { ROLES_DEVIS } from './droits';
import { connecteGuard, deconnecteGuard } from './guards';
import { Role } from './models';

describe('gardes de route', () => {
  let role: Role | null;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { get role() { return role; } } }],
    });
  });

  const route = (roles?: Role[]) => ({ data: roles ? { roles } : {} }) as unknown as ActivatedRouteSnapshot;
  const lancer = (garde: typeof connecteGuard, r: ActivatedRouteSnapshot) =>
    TestBed.runInInjectionContext(() => garde(r, {} as RouterStateSnapshot));
  const chemin = (res: unknown) => TestBed.inject(Router).serializeUrl(res as UrlTree);

  it('sans session, une page protégée renvoie à la connexion', () => {
    role = null;
    expect(chemin(lancer(connecteGuard, route()))).toBe('/connexion');
  });

  it('les devis sont fermés au MARKETING (retour à l\'accueil) et ouverts aux autres rôles', () => {
    role = 'MARKETING';
    expect(chemin(lancer(connecteGuard, route(ROLES_DEVIS)))).toBe('/accueil');
    for (const r of ['COMMERCIAL', 'RESPONSABLE', 'ADMIN'] as Role[]) {
      role = r;
      expect(lancer(connecteGuard, route(ROLES_DEVIS))).toBeTrue();
    }
  });

  it('une page sans restriction de rôle est ouverte à toute personne connectée', () => {
    role = 'MARKETING';
    expect(lancer(connecteGuard, route())).toBeTrue();
  });

  it('la page de connexion renvoie à l\'accueil si une session est ouverte', () => {
    role = 'COMMERCIAL';
    expect(chemin(lancer(deconnecteGuard, route()))).toBe('/accueil');
    role = null;
    expect(lancer(deconnecteGuard, route())).toBeTrue();
  });
});
