import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastService } from './core/toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet />
    @if (toast.current(); as t) { <div class="toast" [class]="'toast ' + t.kind" role="status">{{ t.text }}</div> }`,
})
export class AppComponent { toast = inject(ToastService); }
