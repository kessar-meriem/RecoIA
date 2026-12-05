import { Component, inject, signal } from '@angular/core';
import { BookApi } from '../../core/api.service';
import { errorMessage } from '../../core/interceptors';
import { ImportResult } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CsvImportPanelComponent } from '../../shared/csv-import-panel.component';

@Component({
  standalone: true,
  imports: [CsvImportPanelComponent],
  template: `<h1>Import CSV</h1><app-csv-import-panel [busy]="busy()" [result]="result()" (upload)="send($event)" />`,
})
export class ImportComponent {
  private api = inject(BookApi); private toast = inject(ToastService);
  busy = signal(false); result = signal<ImportResult | null>(null);
  send(f: File) {
    this.busy.set(true);
    this.api.importCsv(f).subscribe({
      next: r => { this.busy.set(false); this.result.set(r); this.toast.ok(`${r.imported} livre(s) importé(s).`); },
      error: e => { this.busy.set(false); this.toast.error(errorMessage(e)); } });
  }
}
