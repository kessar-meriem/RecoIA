import { Routes } from '@angular/router';
import { StudentShellComponent } from './student-shell.component';

export const STUDENT_ROUTES: Routes = [{
  path: '', component: StudentShellComponent, children: [
    { path: '', pathMatch: 'full', loadComponent: () => import('./dashboard.component').then(m => m.DashboardComponent) },
    { path: 'profile', loadComponent: () => import('./profile.component').then(m => m.ProfileComponent) },
    { path: 'books', loadComponent: () => import('./catalog.component').then(m => m.CatalogComponent) },
    { path: 'books/:id', loadComponent: () => import('./book-detail.component').then(m => m.BookDetailComponent) },
    { path: 'recommendations', loadComponent: () => import('./recommendations.component').then(m => m.RecommendationsComponent) },
    { path: 'favorites', loadComponent: () => import('./favorites.component').then(m => m.FavoritesComponent) },
    { path: 'history', loadComponent: () => import('./history.component').then(m => m.HistoryComponent) },
    { path: 'ratings', loadComponent: () => import('./ratings.component').then(m => m.RatingsComponent) },
  ],
}];
