import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookApi, InteractionApi } from '../../core/api.service';
import { Book, ConsultationDto } from '../../core/models';

@Component({
  standalone: true,
  imports: [DatePipe, RouterLink],
  template: `<h1>Historique de consultation</h1>
    @if (!items().length) { <p class="muted">Aucune consultation enregistrée.</p> }
    @else { <table><thead><tr><th>Livre</th><th>Auteurs</th><th>Consulté le</th></tr></thead><tbody>
      @for (c of items(); track c.id) { <tr>
        <td><a [routerLink]="['/app/books', c.bookId]">{{ books().get(c.bookId)?.title ?? 'Livre #' + c.bookId }}</a></td>
        <td>{{ books().get(c.bookId)?.authors }}</td><td>{{ c.viewedAt | date: 'dd/MM/yyyy HH:mm' }}</td></tr> }
    </tbody></table> }`,
})
export class HistoryComponent {
  items = signal<ConsultationDto[]>([]); books = signal<Map<number, Book>>(new Map());
  constructor() {
    const bookApi = inject(BookApi);
    inject(InteractionApi).history().subscribe(h => {
      this.items.set(h);
      bookApi.batch([...new Set(h.map(x => x.bookId))]).subscribe(m => this.books.set(m));
    });
  }
}
