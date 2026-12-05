import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/interceptors';
import { PublicHeaderComponent } from './public-header.component';

export function sameAs(a: string, b: string) {
  return (g: AbstractControl): ValidationErrors | null => g.get(a)?.value === g.get(b)?.value ? null : { mismatch: true };
}

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PublicHeaderComponent],
  template: `<app-public-header />
    <section class="container" style="max-width:440px">
      <h1>Créer un compte</h1>
      <form class="card" [formGroup]="form" (ngSubmit)="submit()">
        <label>E-mail<input type="email" formControlName="email" autocomplete="username" /></label>
        <label>Mot de passe (8 caractères minimum)<input type="password" formControlName="password" autocomplete="new-password" /></label>
        @if (form.controls.password.touched && form.controls.password.invalid) { <small class="error">8 à 72 caractères.</small> }
        <label>Confirmation<input type="password" formControlName="confirm" autocomplete="new-password" /></label>
        @if (form.hasError('mismatch') && form.controls.confirm.touched) { <small class="error">Les mots de passe diffèrent.</small> }
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button class="btn" [disabled]="form.invalid || busy()">{{ busy() ? 'Création…' : 'Créer mon compte' }}</button>
        <small>Déjà inscrit ? <a routerLink="/login"><u>Connexion</u></a></small>
      </form></section>`,
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(190)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirm: ['', Validators.required],
  }, { validators: sameAs('password', 'confirm') });
  busy = signal(false);
  error = signal('');

  submit() {
    if (this.form.invalid) return;
    this.busy.set(true); this.error.set('');
    const { email, password } = this.form.getRawValue();
    this.auth.register(email, password).subscribe({
      next: () => this.router.navigate(['/app/profile']),
      error: e => { this.busy.set(false); this.error.set(errorMessage(e)); },
    });
  }
}
