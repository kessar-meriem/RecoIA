import { Component } from '@angular/core';
import { NavItem, ShellComponent } from '../../shared/shell.component';

@Component({ standalone: true, imports: [ShellComponent], template: `<app-shell [items]="items" />` })
export class AdminShellComponent {
  items: NavItem[] = [
    { label: 'Tableau de bord', path: '/admin' }, { label: 'Livres', path: '/admin/books' },
    { label: 'Import CSV', path: '/admin/import' }, { label: 'Étudiants', path: '/admin/students' },
    { label: 'Interactions', path: '/admin/interactions' }, { label: 'Recommandations', path: '/admin/recommendations' },
  ];
}
