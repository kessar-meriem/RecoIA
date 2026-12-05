import { Component, input, output, signal } from '@angular/core';
import { ImportResult } from '../core/models';

export const MAX_CSV_BYTES = 5 * 1024 * 1024;

/** Controle cote client (le serveur re-valide tout) : extension .csv, non vide, <= 5 Mo. */
export function validateCsv(file: File | null | undefined): string | null {
  if (!file) return 'Choisissez un fichier.';
  if (!file.name.toLowerCase().endsWith('.csv')) return 'Le fichier doit avoir l’extension .csv.';
  if (file.size === 0) return 'Le fichier est vide.';
  if (file.size > MAX_CSV_BYTES) return 'Le fichier dépasse 5 Mo.';
  return null;
}

@Component({
  selector: 'app-csv-import-panel',
  standalone: true,
  template: `
    <div class="card">
      <p>Colonnes obligatoires : <code>title</code>, <code>authors</code>, <code>genres</code> (séparés par <code>|</code>).
         Optionnelles : <code>isbn</code>, <code>external_id</code>, <code>description</code>, <code>image_url</code>, <code>year</code>. Encodage UTF-8.</p>
      <input type="file" accept=".csv,text/csv" (change)="onFile($event)" aria-label="Fichier CSV" />
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <button class="btn" type="button" [disabled]="!file || busy()" (click)="send()">{{ busy() ? 'Import…' : 'Importer' }}</button>
      @if (result(); as r) {
        <div class="result">
          <p><strong>{{ r.imported }}</strong> importé(s), <strong>{{ r.rejected }}</strong> rejeté(s).</p>
          @if (r.rejections.length) {
            <table><thead><tr><th>Ligne</th><th>Motif</th></tr></thead>
              <tbody>@for (x of r.rejections; track x.line) { <tr><td>{{ x.line }}</td><td>{{ x.reason }}</td></tr> }</tbody></table>
          }
        </div>
      }
    </div>`,
})
export class CsvImportPanelComponent {
  busy = input(false);
  result = input<ImportResult | null>(null);
  upload = output<File>();
  error = signal<string | null>(null);
  file: File | null = null;

  onFile(ev: Event) {
    this.file = (ev.target as HTMLInputElement).files?.[0] ?? null;
    this.error.set(this.file ? validateCsv(this.file) : null);
    if (this.error()) this.file = null;
  }
  send() {
    const err = validateCsv(this.file);
    this.error.set(err);
    if (!err && this.file) this.upload.emit(this.file);
  }
}
