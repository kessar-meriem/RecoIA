import { Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';

export interface NavItem { label: string; path: string; }

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="top">
      <div class="container row spread">
        <a routerLink="/" class="brand">Reco<span>IA</span></a>
        <nav class="nav" aria-label="Navigation principale">
          @for (n of items(); track n.path) {
            <a [routerLink]="n.path" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: n.path === '/app' || n.path === '/admin' }">{{ n.label }}</a>
          }
        </nav>
        <button class="btn ghost" type="button" (click)="auth.logout()">Déconnexion</button>
      </div>
    </header>
    <main class="container"><router-outlet /></main>`,
  styles: [`.top{background:var(--paper);border-bottom:1px solid var(--line);position:sticky;top:0;z-index:10}
    .brand{font-family:var(--serif);font-size:1.4rem}.brand span{color:var(--accent)}
    .nav{display:flex;gap:.2rem;flex-wrap:wrap}.nav a{padding:.35rem .7rem;border-radius:8px;font-size:.92rem}
    .nav a:hover,.nav a.on{background:var(--accent-soft)}`],
})
export class ShellComponent {
  auth = inject(AuthService);
  items = input<NavItem[]>([]);
}
