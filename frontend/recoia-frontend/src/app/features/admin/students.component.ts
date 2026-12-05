import { Component, inject, signal } from '@angular/core';
import { timeout } from 'rxjs';
import { StudentApi } from '../../core/api.service';
import { StudentProfile } from '../../core/models';
import { PaginationComponent } from '../../shared/pagination.component';
import { loadErrorMessage } from './dashboard.component';

@Component({
  standalone: true,
  imports: [PaginationComponent],
  template: `<h1>Étudiants <small class="muted">({{ total() }})</small></h1>
    @if (loading()) { <p class="muted">Chargement…</p> }
    @if (error()) { <div class="card"><p class="error" role="alert">{{ error() }}</p><button class="btn" type="button" (click)="load(page())">Réessayer</button></div> }
    @if (!loading() && !error() && !rows().length) { <p class="muted">Aucun profil étudiant pour l’instant.</p> }
    <table><thead><tr><th>Nom</th><th>Université</th><th>Filière</th><th>Niveau</th><th>Centres d’intérêt</th></tr></thead><tbody>
      @for (s of rows(); track s.id) { <tr><td>{{ s.fullName }}</td><td>{{ s.university }}</td><td>{{ s.fieldOfStudy }}</td><td>{{ s.level }}</td><td>{{ s.interests.join(', ') }}</td></tr> }
    </tbody></table>
    <app-pagination [page]="page()" [totalPages]="totalPages()" (pageChange)="load($event)" />`,
})
export class StudentsComponent {
  private api = inject(StudentApi);
  rows = signal<StudentProfile[]>([]); page = signal(0); totalPages = signal(0); total = signal(0);
  loading = signal(false); error = signal('');
  constructor() { this.load(0); }
  load(p: number) {
    this.loading.set(true); this.error.set('');
    this.api.list(p).pipe(timeout(20000)).subscribe({
      next: r => { this.rows.set(r.content); this.page.set(r.number); this.totalPages.set(r.totalPages); this.total.set(r.totalElements); this.loading.set(false); },
      error: e => { this.loading.set(false); this.error.set(loadErrorMessage(e)); },
    });
  }
}
