import { Component, inject, signal } from '@angular/core';
import { BookApi, InteractionApi } from '../../core/api.service';
import { errorMessage } from '../../core/interceptors';
import { Book } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { BookCardComponent } from '../../shared/book-card.component';

@Component({
  standalone: true,
  imports: [BookCardComponent],
  template: `<h1>Mes favoris</h1>
    @if (!books().length) { <p class="muted">Vous n’avez pas encore de favoris.</p> }
    <div class="grid">@for (b of books(); track b.id) { <app-book-card [book]="b" [favorite]="true" (favoriteToggled)="remove($event)" /> }</div>`,
})
export class FavoritesComponent {
  private inter = inject(InteractionApi); private toast = inject(ToastService);
  books = signal<Book[]>([]);
  constructor() {
    const bookApi = inject(BookApi);
    this.inter.favorites().subscribe(f => bookApi.batch(f.map(x => x.bookId)).subscribe(m => this.books.set(f.map(x => m.get(x.bookId)).filter((b): b is Book => !!b))));
  }
  remove(b: Book) {
    this.inter.removeFavorite(b.id).subscribe({ next: () => this.books.update(l => l.filter(x => x.id !== b.id)), error: e => this.toast.error(errorMessage(e)) });
  }
}
