import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-public-header',
  standalone: true,
  imports: [RouterLink],
  template: `<header class="container row spread">
    <a routerLink="/" class="brand">Reco<span>IA</span></a>
    <nav class="row">
      <a routerLink="/about">Présentation</a>
      @if (auth.isLoggedIn()) { <a class="btn" [routerLink]="auth.homeRoute()">Mon espace</a> }
      @else { <a routerLink="/login">Connexion</a><a class="btn" routerLink="/register">Créer un compte</a> }
    </nav></header>`,
  styles: [`.brand{font-family:var(--serif);font-size:1.5rem}.brand span{color:var(--accent)}`],
})
export class PublicHeaderComponent { auth = inject(AuthService); }
