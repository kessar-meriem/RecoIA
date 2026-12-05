import { Component, inject, signal } from '@angular/core';
import { BookApi, InteractionApi } from '../../core/api.service';
import { errorMessage } from '../../core/interceptors';
import { Book } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { BookCardComponent } from '../../shared/book-card.component';
import { PaginationComponent } from '../../shared/pagination.component';
import { SearchFilterBarComponent } from '../../shared/search-filter-bar.component';

@Component({
  standalone: true,
  imports: [BookCardComponent, PaginationComponent, SearchFilterBarComponent],
  template: `
    <h1>Catalogue</h1>
    <app-search-filter-bar [genres]="genres()" (changed)="onFilter($event)" />
    @if (loading()) { <p class="muted">Chargement…</p> }
    @else if (!books().length) { <p class="muted" style="margin-top:1rem">Aucun livre ne correspond à votre recherche.</p> }
    <div class="grid" style="margin-top:1rem">
      @for (b of books(); track b.id) {
        <app-book-card [book]="b" [favorite]="favs().has(b.id)" (favoriteToggled)="toggleFav($event)" />
      }
    </div>
    <app-pagination [page]="page()" [totalPages]="totalPages()" (pageChange)="go($event)" />`,
})
export class CatalogComponent {
  private api = inject(BookApi);
  private inter = inject(InteractionApi);
  private toast = inject(ToastService);
  books = signal<Book[]>([]); genres = signal<string[]>([]); favs = signal<Set<number>>(new Set());
  page = signal(0); totalPages = signal(0); loading = signal(false);
  private q = ''; private genre = '';

  constructor() {
    this.api.genres().subscribe(g => this.genres.set(g));
    this.inter.favorites().subscribe(f => this.favs.set(new Set(f.map(x => x.bookId))));
  }
  onFilter(f: { q: string; genre: string }) { this.q = f.q; this.genre = f.genre; this.go(0); }
  go(p: number) {
    this.loading.set(true);
    this.api.search(this.q, this.genre, p).subscribe({
      next: r => { this.books.set(r.content); this.page.set(r.number); this.totalPages.set(r.totalPages); this.loading.set(false); },
      error: e => { this.loading.set(false); this.toast.error(errorMessage(e)); },
    });
  }
  toggleFav(b: Book) {
    const has = this.favs().has(b.id);
    (has ? this.inter.removeFavorite(b.id) : this.inter.addFavorite(b.id)).subscribe({
      next: () => this.favs.update(s => { const n = new Set(s); has ? n.delete(b.id) : n.add(b.id); return n; }),
      error: e => this.toast.error(errorMessage(e)),
    });
  }
}
