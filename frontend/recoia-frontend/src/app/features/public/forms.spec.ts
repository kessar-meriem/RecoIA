import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LoginComponent } from './login.component';
import { RegisterComponent } from './register.component';

describe('formulaires publics', () => {
  beforeEach(() => { localStorage.clear(); TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] }); });

  it('login : formulaire invalide tant que l e-mail est faux', () => {
    const f = TestBed.createComponent(LoginComponent); f.detectChanges();
    const c = f.componentInstance;
    c.form.setValue({ email: 'pas-un-email', password: 'x' }); expect(c.form.invalid).toBeTrue();
    c.form.setValue({ email: 'a@b.dz', password: 'x' }); expect(c.form.valid).toBeTrue();
  });

  it('login : 401 affiche un message clair', () => {
    const f = TestBed.createComponent(LoginComponent); f.detectChanges();
    f.componentInstance.form.setValue({ email: 'a@b.dz', password: 'faux' });
    f.componentInstance.submit();
    TestBed.inject(HttpTestingController).expectOne('/api/auth/login').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(f.componentInstance.error()).toContain('incorrect');
  });

  it('inscription : mot de passe court ou confirmation differente refuses', () => {
    const f = TestBed.createComponent(RegisterComponent); f.detectChanges();
    const c = f.componentInstance;
    c.form.setValue({ email: 'a@b.dz', password: 'court', confirm: 'court' }); expect(c.form.invalid).toBeTrue();
    c.form.setValue({ email: 'a@b.dz', password: 'longmotdepasse', confirm: 'autre' }); expect(c.form.hasError('mismatch')).toBeTrue();
    c.form.setValue({ email: 'a@b.dz', password: 'longmotdepasse', confirm: 'longmotdepasse' }); expect(c.form.valid).toBeTrue();
  });
});
