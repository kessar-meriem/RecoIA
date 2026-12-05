import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BookApi } from '../../core/api.service';
import { errorMessage } from '../../core/interceptors';
import { Book } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { ConfirmDialogComponent } from '../../shared/confirm-dialog.component';
import { PaginationComponent } from '../../shared/pagination.component';
import { SearchFilterBarComponent } from '../../shared/search-filter-bar.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, PaginationComponent, SearchFilterBarComponent, ConfirmDialogComponent],
  template: `
    <div class="row spread"><h1>Livres</h1><button class="btn" type="button" (click)="startCreate()">+ Nouveau livre</button></div>
    @if (editing() !== null) {
      <form class="card" [formGroup]="form" (ngSubmit)="save()">
        <h2>{{ editing() === 0 ? 'Nouveau livre' : 'Modifier le livre' }}</h2>
        <label>Titre *<input formControlName="title" maxlength="300" /></label>
        <label>Auteurs *<input formControlName="authors" maxlength="500" /></label>
        <label>Genres * (séparés par des virgules)<input formControlName="genres" placeholder="fantasy, fiction" /></label>
        <div class="row"><label>ISBN<input formControlName="isbn" maxlength="20" /></label>
          <label>Année<input type="number" formControlName="publicationYear" min="0" max="2100" /></label></div>
        <label>URL de la couverture<input formControlName="imageUrl" maxlength="500" /></label>
        <label>Description<textarea rows="4" formControlName="description"></textarea></label>
        <div class="row"><button class="btn" [disabled]="form.invalid || busy()">Enregistrer</button>
          <button class="btn ghost" type="button" (click)="editing.set(null)">Annuler</button></div>
      </form>
    }
    <app-search-filter-bar [genres]="genres()" (changed)="onFilter($event)" />
    <table style="margin-top:1rem"><thead><tr><th>Titre</th><th>Auteurs</th><th>Genres</th><th></th></tr></thead><tbody>
      @for (b of books(); track b.id) { <tr><td>{{ b.title }}</td><td>{{ b.authors }}</td><td>{{ b.genres.join(', ') }}</td>
        <td class="row"><button class="btn ghost" type="button" (click)="startEdit(b)">Modifier</button>
          <button class="btn ghost" type="button" (click)="toDelete.set(b)">Supprimer</button></td></tr> }
    </tbody></table>
    <app-pagination [page]="page()" [totalPages]="totalPages()" (pageChange)="load($event)" />
    <app-confirm-dialog [open]="toDelete() !== null" [message]="'Supprimer « ' + (toDelete()?.title ?? '') + ' » ?'"
      (confirmed)="remove()" (cancelled)="toDelete.set(null)" />`,
})
export class AdminBooksComponent {
  private api = inject(BookApi); private fb = inject(FormBuilder); private toast = inject(ToastService);
  books = signal<Book[]>([]); genres = signal<string[]>([]); page = signal(0); totalPages = signal(0);
  editing = signal<number | null>(null); toDelete = signal<Book | null>(null); busy = signal(false);
  private q = ''; private genre = '';
  form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(300)]], authors: ['', [Validators.required, Validators.maxLength(500)]],
    genres: ['', Validators.required], isbn: [''], publicationYear: [null as number | null], imageUrl: [''], description: [''],
  });
  constructor() { this.api.genres().subscribe(g => this.genres.set(g)); }

  onFilter(f: { q: string; genre: string }) { this.q = f.q; this.genre = f.genre; this.load(0); }
  load(p: number) {
    this.api.search(this.q, this.genre, p, 15).subscribe({
      next: r => { this.books.set(r.content); this.page.set(r.number); this.totalPages.set(r.totalPages); },
      error: e => this.toast.error(errorMessage(e)) });
  }
  startCreate() { this.form.reset({ title: '', authors: '', genres: '', isbn: '', publicationYear: null, imageUrl: '', description: '' }); this.editing.set(0); }
  startEdit(b: Book) {
    this.form.reset({ title: b.title, authors: b.authors, genres: b.genres.join(', '), isbn: b.isbn ?? '',
      publicationYear: b.publicationYear ?? null, imageUrl: b.imageUrl ?? '', description: b.description ?? '' });
    this.editing.set(b.id);
  }
  save() {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const genres = v.genres.split(',').map(g => g.trim().toLowerCase()).filter(Boolean);
    if (!genres.length) { this.toast.error('Indiquez au moins un genre.'); return; }
    const body = { title: v.title, authors: v.authors, genres, isbn: v.isbn || null, description: v.description || null,
      imageUrl: v.imageUrl || null, publicationYear: v.publicationYear };
    const id = this.editing()!;
    this.busy.set(true);
    (id === 0 ? this.api.create(body) : this.api.update(id, body)).subscribe({
      next: () => { this.busy.set(false); this.editing.set(null); this.toast.ok('Livre enregistré.'); this.load(this.page()); },
      error: e => { this.busy.set(false); this.toast.error(errorMessage(e)); } });
  }
  remove() {
    const b = this.toDelete(); if (!b) return;
    this.api.remove(b.id).subscribe({
      next: () => { this.toDelete.set(null); this.toast.ok('Livre supprimé.'); this.load(this.page()); },
      error: e => { this.toDelete.set(null); this.toast.error(errorMessage(e)); } });
  }
}
