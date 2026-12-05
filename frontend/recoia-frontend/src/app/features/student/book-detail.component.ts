import { Component, inject, input, signal, effect } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BookApi, InteractionApi } from '../../core/api.service';
import { errorMessage } from '../../core/interceptors';
import { Book } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { PLACEHOLDER } from '../../shared/book-card.component';
import { RatingStarsComponent } from '../../shared/rating-stars.component';

@Component({
  standalone: true,
  imports: [RatingStarsComponent, RouterLink],
  template: `
    <a routerLink="/app/books" class="muted">← Catalogue</a>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (book(); as b) {
      <article class="card detail">
        <img [src]="b.imageUrl || placeholder" [alt]="'Couverture de ' + b.title" (error)="fallback($event)" />
        <div class="stack">
          <h1>{{ b.title }}</h1>
          <p class="muted">{{ b.authors }}@if (b.publicationYear) { · {{ b.publicationYear }} }</p>
          @if (b.averageRating) { <p>★ {{ b.averageRating.toFixed(2) }} <span class="muted">({{ b.ratingsCount }} avis)</span></p> }
          <div class="row">@for (g of b.genres; track g) { <span class="chip small">{{ g }}</span> }</div>
          <p>{{ b.description || 'Pas de description disponible.' }}</p>
          <div class="row"><strong>Ma note</strong><app-rating-stars [value]="myRating()" (rated)="rate($event)" /></div>
          <div><button class="btn ghost" type="button" (click)="toggleFav()">{{ fav() ? '♥ Retirer des favoris' : '♡ Ajouter aux favoris' }}</button></div>
        </div>
      </article>
    }`,
  styles: [`.detail{display:grid;grid-template-columns:200px 1fr;gap:1.5rem;margin-top:1rem}img{width:100%;border-radius:10px;background:#e9e2d0}
    @media (max-width:640px){.detail{grid-template-columns:1fr}}`],
})
export class BookDetailComponent {
  id = input.required<string>();                        // lie au parametre de route (withComponentInputBinding)
  private api = inject(BookApi); private inter = inject(InteractionApi); private toast = inject(ToastService);
  book = signal<Book | null>(null); myRating = signal(0); fav = signal(false); error = signal('');
  placeholder = PLACEHOLDER;

  constructor() {
    effect(() => {
      const id = Number(this.id());
      if (!Number.isInteger(id) || id <= 0) { this.error.set('Identifiant de livre invalide.'); return; }
      this.api.get(id).subscribe({
        next: b => { this.book.set(b); this.inter.consult(id).subscribe({ error: () => undefined }); },
        error: e => this.error.set(e.status === 404 ? 'Livre introuvable.' : errorMessage(e)),
      });
      this.inter.ratings().subscribe(r => this.myRating.set(r.find(x => x.bookId === id)?.stars ?? 0));
      this.inter.favorites().subscribe(f => this.fav.set(f.some(x => x.bookId === id)));
    });
  }
  rate(n: number) {
    const b = this.book(); if (!b) return;
    this.inter.rate(b.id, n).subscribe({ next: () => { this.myRating.set(n); this.toast.ok('Note enregistrée.'); }, error: e => this.toast.error(errorMessage(e)) });
  }
  toggleFav() {
    const b = this.book(); if (!b) return;
    (this.fav() ? this.inter.removeFavorite(b.id) : this.inter.addFavorite(b.id)).subscribe({
      next: () => this.fav.update(v => !v), error: e => this.toast.error(errorMessage(e)) });
  }
  fallback(ev: Event) { const i = ev.target as HTMLImageElement; if (i.src !== PLACEHOLDER) i.src = PLACEHOLDER; }
}
