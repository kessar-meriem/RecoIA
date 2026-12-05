import { Injectable, signal } from '@angular/core';

export interface Toast { kind: 'ok' | 'error'; text: string; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly current = signal<Toast | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;
  ok(text: string) { this.show({ kind: 'ok', text }); }
  error(text: string) { this.show({ kind: 'error', text }); }
  private show(t: Toast) {
    this.current.set(t);
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.current.set(null), 4500);
  }
}
