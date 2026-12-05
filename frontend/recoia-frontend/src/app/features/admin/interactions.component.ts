import { Component, computed, inject, signal } from '@angular/core';
import { timeout } from 'rxjs';
import { InteractionApi } from '../../core/api.service';
import { ChartCardComponent } from '../../shared/chart-card.component';
import { StatCardComponent } from '../../shared/stat-card.component';
import { loadErrorMessage } from './dashboard.component';

@Component({
  standalone: true,
  imports: [StatCardComponent, ChartCardComponent],
  template: `<h1>Analyse des interactions</h1>
    @if (loading()) { <p class="muted">Chargement…</p> }
    @if (error()) { <div class="card"><p class="error" role="alert">{{ error() }}</p><button class="btn" type="button" (click)="load()">Réessayer</button></div> }
    <div class="grid wide"><app-stat-card label="Notes" [value]="s()['ratings'] ?? 0" /><app-stat-card label="Favoris" [value]="s()['favorites'] ?? 0" />
      <app-stat-card label="Consultations" [value]="s()['consultations'] ?? 0" /></div>
    <div style="margin-top:1.2rem"><app-chart-card title="Volume par type d’interaction" type="bar" [labels]="labels()" [data]="values()" /></div>`,
})
export class InteractionsComponent {
  private api = inject(InteractionApi);
  s = signal<Record<string, number | undefined>>({});
  loading = signal(false);
  error = signal('');
  labels = computed(() => Object.keys(this.s()));
  values = computed(() => Object.values(this.s()).map(v => v ?? 0));
  constructor() { this.load(); }
  load() {
    this.loading.set(true); this.error.set('');
    this.api.adminStats().pipe(timeout(20000)).subscribe({
      next: v => { this.s.set(v); this.loading.set(false); },
      error: e => { this.loading.set(false); this.error.set(loadErrorMessage(e)); },
    });
  }
}
