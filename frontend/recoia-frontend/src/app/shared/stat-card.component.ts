import { Component, input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  template: `<div class="card stat"><span class="stat-label">{{ label() }}</span>
    <strong class="stat-value">{{ value() }}</strong>@if (hint()) { <small>{{ hint() }}</small> }</div>`,
  styles: [`.stat{display:flex;flex-direction:column;gap:.2rem}.stat-label{color:var(--muted);font-size:.85rem}
    .stat-value{font-family:var(--serif);font-size:2rem;color:var(--navy)}small{color:var(--muted)}`],
})
export class StatCardComponent {
  label = input.required<string>();
  value = input.required<string | number>();
  hint = input('');
}
