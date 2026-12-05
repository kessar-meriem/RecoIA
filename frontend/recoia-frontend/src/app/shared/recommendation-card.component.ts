import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Book, RecommendationDto } from '../core/models';
import { PLACEHOLDER } from './book-card.component';

@Component({
  selector: 'app-recommendation-card',
  standalone: true,
  imports: [RouterLink],
  template: `
    <article class="card reco">
      <a [routerLink]="['/app/books', reco().bookId]" class="cover-link">
        <img class="thumb" [src]="book()?.imageUrl || placeholder" [alt]="'Couverture de ' + (book()?.title ?? 'ce livre')"
             loading="lazy" (error)="fallback($event)" />
      </a>
      <div class="reco-body">
        <a [routerLink]="['/app/books', reco().bookId]" [title]="book()?.title ?? ''">
          <h3>{{ book()?.title ?? 'Livre #' + reco().bookId }}</h3>
        </a>
        <p class="authors" [title]="book()?.authors ?? ''">{{ book()?.authors }}</p>
        <p class="why" [title]="reco().reason">{{ reco().reason }}</p>

        <div class="score" [attr.aria-label]="'Pertinence ' + percent() + '%'">
          <div class="meter"><span [style.width.%]="percent()"></span></div>
          <small>Pertinence : {{ percent() }} %</small>
        </div>

        <div class="actions">
          @if (reco().status === 'PENDING') {
            <button class="btn" type="button" (click)="accept.emit(reco())">Intéressé</button>
            <button class="btn ghost" type="button" (click)="reject.emit(reco())">Pas pour moi</button>
          } @else {
            <span class="chip" [class.active]="reco().status === 'ACCEPTED'">{{ reco().status === 'ACCEPTED' ? 'Accepté' : 'Rejeté' }}</span>
          }
        </div>
      </div>
    </article>`,
  styles: [`
    :host { display: block; min-width: 0; }
    .reco { display: flex; gap: 1rem; height: 100%; align-items: flex-start; }
    .cover-link { flex: 0 0 auto; }
    .thumb { display: block; width: 96px; height: 144px; object-fit: cover; border-radius: 8px; background: #e9e2d0; }
    .reco-body { flex: 1 1 0; min-width: 0; align-self: stretch; display: flex; flex-direction: column; gap: .35rem; }
    h3 { margin: 0; font-family: var(--serif); font-size: 1.05rem; line-height: 1.25; overflow-wrap: anywhere;
         display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .authors { margin: 0; font-size: .9rem; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .why { margin: .1rem 0; font-size: .88rem; font-style: italic; color: #44506b; overflow-wrap: anywhere;
           display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .score { display: flex; align-items: center; gap: .6rem; margin-top: .15rem; }
    .score small { white-space: nowrap; color: var(--muted); }
    .meter { flex: 1; height: 6px; background: #e9e2d0; border-radius: 4px; overflow: hidden; }
    .meter span { display: block; height: 100%; background: var(--accent); }
    .actions { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: auto; padding-top: .5rem; }
    .actions .btn { white-space: nowrap; padding: .45rem .85rem; font-size: .9rem; }
    @media (max-width: 420px) { .thumb { width: 72px; height: 108px; } .reco { gap: .75rem; } }
  `],
})
export class RecommendationCardComponent {
  reco = input.required<RecommendationDto>();
  book = input<Book | undefined>();
  accept = output<RecommendationDto>();
  reject = output<RecommendationDto>();
  placeholder = PLACEHOLDER;
  percent() { return Math.max(0, Math.min(100, Math.round(this.reco().score * 100))); }
  fallback(ev: Event) { const i = ev.target as HTMLImageElement; if (i.src !== this.placeholder) i.src = this.placeholder; }
}