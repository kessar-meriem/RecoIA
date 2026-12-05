import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (open()) {
      <div class="backdrop" (click)="cancelled.emit()">
        <div class="dialog card" role="alertdialog" aria-modal="true" (click)="$event.stopPropagation()">
          <p>{{ message() }}</p>
          <div class="row">
            <button class="btn ghost" type="button" (click)="cancelled.emit()">Annuler</button>
            <button class="btn danger" type="button" (click)="confirmed.emit()">Confirmer</button>
          </div>
        </div>
      </div>
    }`,
  styles: [`.backdrop{position:fixed;inset:0;background:rgba(20,33,61,.45);display:grid;place-items:center;z-index:50}
    .dialog{max-width:420px}.row{display:flex;gap:.5rem;justify-content:flex-end}`],
})
export class ConfirmDialogComponent {
  open = input(false);
  message = input('Confirmer cette action ?');
  confirmed = output<void>();
  cancelled = output<void>();
}
