import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Book } from '../core/models';

export const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="#e9e2d0"/>' +
  '<text x="100" y="155" font-family="serif" font-size="18" text-anchor="middle" fill="#14213d">RecoIA</text></svg>');

@Component({
  selector: 'app-book-card',
  standalone: true,
  imports: [RouterLink],
  template: `
    <article class="card book">
      <a [routerLink]="['/app/books', book().id]" class="cover-link">
        <img class="cover" [src]="book().imageUrl || placeholder" [alt]="'Couverture de ' + book().title"
             loading="lazy" (error)="onError($event)" />
      </a>
      <div class="book-body">
        <a [routerLink]="['/app/books', book().id]"><h3>{{ book().title }}</h3></a>
        <p class="muted">{{ book().authors }}</p>
        @if (book().averageRating) { <p class="rate">★ {{ book().averageRating!.toFixed(2) }}</p> }
        <div class="chips">@for (g of book().genres.slice(0, 3); track g) { <span class="chip small">{{ g }}</span> }</div>
        @if (showFavorite()) {
          <button class="btn ghost fav" type="button" (click)="favoriteToggled.emit(book())"
                  [attr.aria-pressed]="favorite()">{{ favorite() ? '♥ Retirer' : '♡ Favori' }}</button>
        }
      </div>
    </article>`,
  styles: [`.book{display:flex;flex-direction:column;gap:.75rem;height:100%;transition:transform .15s}.book:hover{transform:translateY(-3px)}
    .cover{width:100%;aspect-ratio:2/3;object-fit:cover;border-radius:8px;background:#e9e2d0}
    h3{font-family:var(--serif);font-size:1rem;margin:.1rem 0;line-height:1.25}p{margin:.1rem 0}.rate{color:var(--accent);font-weight:600}
    .book-body{display:flex;flex-direction:column;gap:.35rem;flex:1}.fav{margin-top:auto}`],
})
export class BookCardComponent {
  book = input.required<Book>();
  favorite = input(false);
  showFavorite = input(true);
  favoriteToggled = output<Book>();
  placeholder = PLACEHOLDER;

  onError(ev: Event) {
    const img = ev.target as HTMLImageElement;
    if (img.src !== this.placeholder) img.src = this.placeholder;   // evite une boucle d'erreurs
  }
}
