import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { ErreursService } from './erreurs.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let auth: { session: { jeton: string } | null; deconnecter: jasmine.Spy };
  let erreurs: jasmine.SpyObj<ErreursService>;

  beforeEach(() => {
    auth = { session: { jeton: 'J' }, deconnecter: jasmine.createSpy('deconnecter') };
    erreurs = jasmine.createSpyObj<ErreursService>('ErreursService', ['signaler']);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(),
        { provide: AuthService, useValue: auth }, { provide: ErreursService, useValue: erreurs },
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  afterEach(() => ctrl.verify());

  it('ajoute le jeton Bearer, sauf sur /login', () => {
    http.get('/api/clients').subscribe();
    http.post('/api/login', {}).subscribe();
    expect(ctrl.expectOne('/api/clients').request.headers.get('Authorization')).toBe('Bearer J');
    expect(ctrl.expectOne('/api/login').request.headers.has('Authorization')).toBeFalse();
  });

  it('401 : déconnexion avec la raison « expiree »', () => {
    http.get('/api/clients').subscribe({ error: () => undefined });
    ctrl.expectOne('/api/clients').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.deconnecter).toHaveBeenCalledWith('expiree');
  });

  it('403 et 5xx : bandeau ; 404 : laissé à l\'écran', () => {
    for (const statut of [403, 503, 404]) {
      http.get('/api/x' + statut).subscribe({ error: () => undefined });
      ctrl.expectOne('/api/x' + statut).flush({ message: 'détail' }, { status: statut, statusText: 'e' });
    }
    expect(erreurs.signaler.calls.allArgs()).toEqual([[403, 'détail'], [503, 'détail']]);
    expect(auth.deconnecter).not.toHaveBeenCalled();
  });
});
