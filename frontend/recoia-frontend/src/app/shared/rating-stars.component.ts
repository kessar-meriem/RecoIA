import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-rating-stars',
  standalone: true,
  template: `
    <span class="stars" role="radiogroup" aria-label="Note">
      @for (n of [1,2,3,4,5]; track n) {
        <button type="button" class="star" [class.on]="n <= value()" [disabled]="readonly()"
                [attr.aria-label]="n + ' sur 5'" (click)="rated.emit(n)">★</button>
      }
    </span>`,
  styles: [`.stars{display:inline-flex;gap:2px}.star{background:none;border:0;font-size:1.3rem;color:#cfc8b8;cursor:pointer;padding:0}
    .star.on{color:#7c3aed}.star:disabled{cursor:default}`],
})
export class RatingStarsComponent {
  value = input(0);
  readonly = input(false);
  rated = output<number>();
}
