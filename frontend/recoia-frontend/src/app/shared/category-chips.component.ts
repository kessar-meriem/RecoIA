import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-category-chips',
  standalone: true,
  template: `
    <div class="chips">
      @for (c of items(); track c) {
        <button type="button" class="chip" [class.active]="isSelected(c)" (click)="toggled.emit(c)">{{ c }}</button>
      }
    </div>`,
  styles: [`.chips{display:flex;flex-wrap:wrap;gap:.4rem}`],
})
export class CategoryChipsComponent {
  items = input<string[]>([]);
  selected = input<string[]>([]);
  toggled = output<string>();
  isSelected(c: string) { return this.selected().includes(c); }
}
