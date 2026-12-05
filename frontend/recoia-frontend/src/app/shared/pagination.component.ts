import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  template: `
    @if (totalPages() > 1) {
      <nav class="pager" aria-label="Pagination">
        <button class="btn ghost" [disabled]="page() <= 0" (click)="pageChange.emit(page() - 1)">← Précédent</button>
        <span>Page {{ page() + 1 }} / {{ totalPages() }}</span>
        <button class="btn ghost" [disabled]="page() >= totalPages() - 1" (click)="pageChange.emit(page() + 1)">Suivant →</button>
      </nav>
    }`,
  styles: [`.pager{display:flex;gap:1rem;align-items:center;justify-content:center;margin:1.5rem 0}`],
})
export class PaginationComponent {
  page = input(0);
  totalPages = input(0);
  pageChange = output<number>();
}
