import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/interceptors';
import { PublicHeaderComponent } from './public-header.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PublicHeaderComponent],
  template: `<app-public-header />
    <section class="container" style="max-width:440px">
      <h1>Connexion</h1>
      <form class="card" [formGroup]="form" (ngSubmit)="submit()">
        <label>E-mail<input type="email" formControlName="email" autocomplete="username" /></label>
        @if (form.controls.email.touched && form.controls.email.invalid) { <small class="error">E-mail invalide.</small> }
        <label>Mot de passe<input type="password" formControlName="password" autocomplete="current-password" /></label>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button class="btn" [disabled]="form.invalid || busy()">{{ busy() ? 'Connexion…' : 'Se connecter' }}</button>
        <small>Pas de compte ? <a routerLink="/register"><u>Inscription</u></a></small>
      </form></section>`,
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  form = this.fb.nonNullable.group({ email: ['', [Validators.required, Validators.email]], password: ['', Validators.required] });
  busy = signal(false);
  error = signal('');

  submit() {
    if (this.form.invalid) return;
    this.busy.set(true); this.error.set('');
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: () => this.router.navigate([this.auth.homeRoute()]),
      error: e => { this.busy.set(false); this.error.set(e.status === 401 ? 'E-mail ou mot de passe incorrect.' : errorMessage(e)); },
    });
  }
}
