import { Component } from '@angular/core';
import { NavItem, ShellComponent } from '../../shared/shell.component';

@Component({ standalone: true, imports: [ShellComponent], template: `<app-shell [items]="items" />` })
export class StudentShellComponent {
  items: NavItem[] = [
    { label: 'Tableau de bord', path: '/app' }, { label: 'Catalogue', path: '/app/books' },
    { label: 'Recommandations', path: '/app/recommendations' }, { label: 'Favoris', path: '/app/favorites' },
    { label: 'Évaluations', path: '/app/ratings' }, { label: 'Historique', path: '/app/history' },
    { label: 'Profil', path: '/app/profile' },
  ];
}
