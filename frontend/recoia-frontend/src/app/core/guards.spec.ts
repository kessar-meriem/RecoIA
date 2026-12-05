import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { authGuard, guestGuard, roleGuard } from './guards';

describe('guards', () => {
  const auth = { isLoggedIn: jasmine.createSpy(), role: jasmine.createSpy(), homeRoute: jasmine.createSpy() };
  const run = (g: any) => TestBed.runInInjectionContext(() => g({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot));
  const path = (r: unknown) => TestBed.inject(Router).serializeUrl(r as UrlTree);

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: AuthService, useValue: auth }] }));

  it('authGuard redirige vers /login si non connecte', () => {
    auth.isLoggedIn.and.returnValue(false);
    expect(path(run(authGuard))).toBe('/login');
  });
  it('authGuard laisse passer un utilisateur connecte', () => {
    auth.isLoggedIn.and.returnValue(true);
    expect(run(authGuard)).toBeTrue();
  });
  it('roleGuard refuse un etudiant sur l espace admin', () => {
    auth.isLoggedIn.and.returnValue(true); auth.role.and.returnValue('STUDENT'); auth.homeRoute.and.returnValue('/app');
    expect(path(run(roleGuard('ADMIN')))).toBe('/app');
  });
  it('roleGuard accepte le bon role', () => {
    auth.isLoggedIn.and.returnValue(true); auth.role.and.returnValue('ADMIN');
    expect(run(roleGuard('ADMIN'))).toBeTrue();
  });
  it('guestGuard renvoie un connecte vers son espace', () => {
    auth.isLoggedIn.and.returnValue(true); auth.homeRoute.and.returnValue('/admin');
    expect(path(run(guestGuard))).toBe('/admin');
  });
});
