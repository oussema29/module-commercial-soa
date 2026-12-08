import { HttpClient } from '@angular/common/http';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService, lireJeton } from './auth.service';

/** Jeton non signé mais de même forme que celui d'auth-service : en-tête.charge.signature (base64url). */
export function faux(charge: object): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${b64({ alg: 'HS256' })}.${b64(charge)}.signature`;
}

describe('lireJeton', () => {
  it('lit sub, role et exp', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    expect(lireJeton(faux({ sub: 'u-1', role: 'MARKETING', exp }))).toEqual({ sub: 'u-1', role: 'MARKETING', exp } as never);
  });

  it('renvoie null pour un texte qui n\'est pas un jeton', () => {
    expect(lireJeton('pas-un-jeton')).toBeNull();
  });
});

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    localStorage.clear();
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule], providers: [{ provide: Router, useValue: router }] });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('connecter enregistre la session : rôle, identifiant et expiration tirés du jeton', () => {
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const jeton = faux({ sub: 'u-7', role: 'COMMERCIAL', exp });
    auth.connecter(' commercial@exemple.tn ', 'secret').subscribe();
    const req = http.expectOne('/api/login');
    expect(req.request.body).toEqual({ email: ' commercial@exemple.tn ', motDePasse: 'secret' });
    req.flush({ jeton, type: 'Bearer', expireDans: 3600, role: 'COMMERCIAL', utilisateurId: 'u-7' });

    expect(auth.role).toBe('COMMERCIAL');
    expect(auth.session?.email).toBe('commercial@exemple.tn');
    expect(auth.session?.expireLe).toBe(exp * 1000);
    expect(JSON.parse(localStorage.getItem('commercial.session')!).jeton).toBe(jeton);
  });

  it('une session expirée est effacée et le rôle devient null', () => {
    localStorage.setItem('commercial.session', JSON.stringify({ jeton: 'x', role: 'ADMIN', utilisateurId: 'a', email: 'a', expireLe: Date.now() + 50 }));
    const nouveau = new AuthService(TestBed.inject(HttpClient), router);
    expect(nouveau.role).toBe('ADMIN');
    jasmine.clock().install();
    jasmine.clock().mockDate(new Date(Date.now() + 1000));
    expect(nouveau.role).toBeNull();
    expect(localStorage.getItem('commercial.session')).toBeNull();
    jasmine.clock().uninstall();
  });

  it('deconnecter efface la session et renvoie à la connexion avec la raison', () => {
    localStorage.setItem('commercial.session', 'quelque chose');
    auth.deconnecter('expiree');
    expect(localStorage.getItem('commercial.session')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/connexion'], { queryParams: { raison: 'expiree' } });
  });
});
