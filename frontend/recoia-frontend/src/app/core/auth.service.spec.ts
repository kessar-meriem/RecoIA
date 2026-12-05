import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

function jwt(expOffsetSec: number): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=/g, '');
  return `${b64({ alg: 'HS256' })}.${b64({ sub: '7', role: 'STUDENT', exp: Math.floor(Date.now() / 1000) + expOffsetSec })}.sig`;
}

describe('AuthService', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    http = TestBed.inject(HttpTestingController);
  });

  it('login stocke la session et expose le role', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.isLoggedIn()).toBeFalse();
    auth.login('a@b.dz', 'secret123').subscribe();
    const req = http.expectOne('/api/auth/login');
    expect(req.request.body).toEqual({ email: 'a@b.dz', password: 'secret123' });
    req.flush({ token: jwt(600), role: 'STUDENT', userId: 7 });
    expect(auth.isLoggedIn()).toBeTrue();
    expect(auth.role()).toBe('STUDENT');
    expect(auth.homeRoute()).toBe('/app');
  });

  it('un token expire n est pas considere connecte', () => {
    const auth = TestBed.inject(AuthService);
    auth.login('a@b.dz', 'x').subscribe();
    http.expectOne('/api/auth/login').flush({ token: jwt(-60), role: 'ADMIN', userId: 1 });
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('logout efface la session', () => {
    const auth = TestBed.inject(AuthService);
    auth.login('a@b.dz', 'x').subscribe();
    http.expectOne('/api/auth/login').flush({ token: jwt(600), role: 'ADMIN', userId: 1 });
    auth.logout(false);
    expect(auth.token).toBeNull();
    expect(localStorage.getItem('recoia.session')).toBeNull();
  });

  it('restaure une session valide au demarrage', () => {
    localStorage.setItem('recoia.session', JSON.stringify({ token: jwt(600), role: 'ADMIN', userId: 1 }));
    expect(TestBed.inject(AuthService).role()).toBe('ADMIN');
  });

  it('ignore une session stockee expiree ou corrompue', () => {
    localStorage.setItem('recoia.session', '{pas du json');
    expect(TestBed.inject(AuthService).isLoggedIn()).toBeFalse();
  });
});
