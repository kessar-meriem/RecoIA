import { Component, DestroyRef, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { combineLatest, debounceTime, startWith } from 'rxjs';

@Component({
  selector: 'app-search-filter-bar',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="filters">
      <input type="search" [formControl]="q" placeholder="Rechercher un titre ou un auteur…" aria-label="Recherche" />
      <select [formControl]="genre" aria-label="Genre">
        <option value="">Tous les genres</option>
        @for (g of genres(); track g) { <option [value]="g">{{ g }}</option> }
      </select>
    </div>`,
  styles: [`.filters{display:flex;gap:.75rem;flex-wrap:wrap}.filters input{flex:1;min-width:220px}`],
})
export class SearchFilterBarComponent {
  genres = input<string[]>([]);
  changed = output<{ q: string; genre: string }>();
  q = new FormControl('', { nonNullable: true });
  genre = new FormControl('', { nonNullable: true });

  constructor() {
    combineLatest([this.q.valueChanges.pipe(startWith('')), this.genre.valueChanges.pipe(startWith(''))])
      .pipe(debounceTime(300), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(([q, genre]) => this.changed.emit({ q: q.trim(), genre }));
  }
}
