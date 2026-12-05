import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { authInterceptor, errorInterceptor, errorMessage } from './interceptors';
import { ToastService } from './toast.service';

describe('interceptors', () => {
  let http: HttpClient; let ctrl: HttpTestingController;
  const authStub = { token: 'tok', logout: jasmine.createSpy('logout') };

  beforeEach(() => {
    authStub.logout.calls.reset();
    TestBed.configureTestingModule({ providers: [
      provideRouter([]), provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])), provideHttpClientTesting(),
      { provide: AuthService, useValue: authStub },
    ] });
    http = TestBed.inject(HttpClient); ctrl = TestBed.inject(HttpTestingController);
  });

  it('ajoute le Bearer aux appels /api', () => {
    http.get('/api/books').subscribe();
    expect(ctrl.expectOne('/api/books').request.headers.get('Authorization')).toBe('Bearer tok');
  });

  it('n envoie jamais le token vers un autre domaine', () => {
    http.get('https://exemple.org/x').subscribe();
    expect(ctrl.expectOne('https://exemple.org/x').request.headers.has('Authorization')).toBeFalse();
  });

  it('401 hors login : deconnexion + message', () => {
    http.get('/api/books').subscribe({ error: () => undefined });
    ctrl.expectOne('/api/books').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(authStub.logout).toHaveBeenCalled();
    expect(TestBed.inject(ToastService).current()?.kind).toBe('error');
  });

  it('401 sur /login ne declenche pas de deconnexion', () => {
    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    ctrl.expectOne('/api/auth/login').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(authStub.logout).not.toHaveBeenCalled();
  });

  it('403 : message de refus', () => {
    http.get('/api/admin/books').subscribe({ error: () => undefined });
    ctrl.expectOne('/api/admin/books').flush({}, { status: 403, statusText: 'Forbidden' });
    expect(TestBed.inject(ToastService).current()?.text).toContain('refusé');
  });

  it('errorMessage explique un 500 sans corps (backend injoignable)', () => {
    const msg = errorMessage({ status: 500, error: null } as never);
    expect(msg).toContain('passerelle (8080)');
  });

  it('errorMessage lit les details de validation du backend', () => {
    const e = { status: 400, error: { details: { email: 'invalide', password: 'trop court' } } } as never;
    expect(errorMessage(e)).toBe('invalide · trop court');
  });
});
