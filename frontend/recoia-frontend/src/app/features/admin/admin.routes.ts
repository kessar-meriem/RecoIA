import { Routes } from '@angular/router';
import { AdminShellComponent } from './admin-shell.component';

export const ADMIN_ROUTES: Routes = [{
  path: '', component: AdminShellComponent, children: [
    { path: '', pathMatch: 'full', loadComponent: () => import('./dashboard.component').then(m => m.AdminDashboardComponent) },
    { path: 'books', loadComponent: () => import('./books.component').then(m => m.AdminBooksComponent) },
    { path: 'import', loadComponent: () => import('./import.component').then(m => m.ImportComponent) },
    { path: 'students', loadComponent: () => import('./students.component').then(m => m.StudentsComponent) },
    { path: 'interactions', loadComponent: () => import('./interactions.component').then(m => m.InteractionsComponent) },
    { path: 'recommendations', loadComponent: () => import('./reco-stats.component').then(m => m.RecoStatsComponent) },
  ],
}];
