import { Routes } from '@angular/router';
import { guestGuard } from '../../core/guards';

export const PUBLIC_ROUTES: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./home.component').then(m => m.HomeComponent) },
  { path: 'about', loadComponent: () => import('./about.component').then(m => m.AboutComponent) },
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./login.component').then(m => m.LoginComponent) },
  { path: 'register', canActivate: [guestGuard], loadComponent: () => import('./register.component').then(m => m.RegisterComponent) },
];
