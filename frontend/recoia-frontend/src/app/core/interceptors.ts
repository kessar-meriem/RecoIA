import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

/** Ajoute le JWT aux appels /api uniquement (jamais vers un autre domaine). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token;
  if (token && req.url.startsWith('/api/')) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};

export function errorMessage(e: HttpErrorResponse): string {
  if (e.status === 0) return 'Serveur injoignable. Vérifiez que la passerelle est démarrée.';
  const body = e.error as { message?: string; details?: Record<string, string> } | null;
  if (body?.details) return Object.values(body.details).join(' · ');
  if (body?.message) return body.message;
  // 5xx sans corps JSON de RecoIA : le serveur de developpement Angular n'a pas pu joindre la passerelle (port 8080),
  // ou un service a plante sans message. La cause precise est dans la console du service.
  if (e.status >= 500) return `Erreur ${e.status} : le backend ne répond pas correctement. Vérifiez que la passerelle (8080) et auth-service (8081) sont démarrés, puis consultez leur console.`;
  return `Erreur ${e.status}`;
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  return next(req).pipe(catchError((e: HttpErrorResponse) => {
    const isLogin = req.url.endsWith('/api/auth/login') || req.url.endsWith('/api/auth/register');
    if (e.status === 401 && !isLogin) { auth.logout(); toast.error('Session expirée, veuillez vous reconnecter.'); }
    else if (e.status === 403) toast.error('Accès refusé pour votre rôle.');
    return throwError(() => e);
  }));
};
