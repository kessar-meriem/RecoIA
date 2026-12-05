import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AuthResponse, Role } from './models';
import { safeStorage } from './storage';

const KEY = 'recoia.session';
interface Session { token: string; role: Role; userId: number; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private session = signal<Session | null>(this.restore());

  readonly isLoggedIn = computed(() => this.session() !== null && !this.isExpired(this.session()!.token));
  readonly role = computed(() => this.session()?.role ?? null);
  readonly userId = computed(() => this.session()?.userId ?? null);
  get token(): string | null { return this.session()?.token ?? null; }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/login', { email, password }).pipe(tap(r => this.store(r)));
  }
  register(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>('/api/auth/register', { email, password }).pipe(tap(r => this.store(r)));
  }
  logout(redirect = true) {
    this.session.set(null);
    safeStorage.remove(KEY);
    if (redirect) this.router.navigate(['/login']);
  }
  homeRoute(): string { return this.role() === 'ADMIN' ? '/admin' : '/app'; }

  private store(r: AuthResponse) {
    const s = { token: r.token, role: r.role, userId: r.userId };
    this.session.set(s);
    safeStorage.set(KEY, JSON.stringify(s));
  }
  private restore(): Session | null {
    try {
      const s = JSON.parse(safeStorage.get(KEY) ?? 'null') as Session | null;
      return s && !this.isExpired(s.token) ? s : null;
    } catch { return null; }
  }
  /** Lecture de la date d'expiration du JWT (sans verifier la signature : c'est le role de la gateway). */
  private isExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now();
    } catch { return true; }
  }
}
