import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookApi, InteractionApi } from '../../core/api.service';
import { errorMessage } from '../../core/interceptors';
import { Book, RatingDto } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { RatingStarsComponent } from '../../shared/rating-stars.component';

@Component({
  standalone: true,
  imports: [RatingStarsComponent, RouterLink],
  template: `<h1>Mes évaluations</h1>
    @if (!items().length) { <p class="muted">Vous n’avez noté aucun livre.</p> }
    @else { <table><thead><tr><th>Livre</th><th>Ma note</th></tr></thead><tbody>
      @for (r of items(); track r.id) { <tr>
        <td><a [routerLink]="['/app/books', r.bookId]">{{ books().get(r.bookId)?.title ?? 'Livre #' + r.bookId }}</a></td>
        <td><app-rating-stars [value]="r.stars" (rated)="change(r, $event)" /></td></tr> }
    </tbody></table> }`,
})
export class RatingsComponent {
  private inter = inject(InteractionApi); private toast = inject(ToastService);
  items = signal<RatingDto[]>([]); books = signal<Map<number, Book>>(new Map());
  constructor() {
    const bookApi = inject(BookApi);
    this.inter.ratings().subscribe(r => { this.items.set(r); bookApi.batch(r.map(x => x.bookId)).subscribe(m => this.books.set(m)); });
  }
  change(r: RatingDto, n: number) {
    this.inter.rate(r.bookId, n).subscribe({
      next: () => this.items.update(l => l.map(x => x.id === r.id ? { ...x, stars: n } : x)),
      error: e => this.toast.error(errorMessage(e)),
    });
  }
}
