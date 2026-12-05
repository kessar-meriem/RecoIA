import { Component, computed, inject, signal } from '@angular/core';
import { timeout } from 'rxjs';
import { RecoApi } from '../../core/api.service';
import { ChartCardComponent } from '../../shared/chart-card.component';
import { StatCardComponent } from '../../shared/stat-card.component';
import { loadErrorMessage } from './dashboard.component';

@Component({
  standalone: true,
  imports: [StatCardComponent, ChartCardComponent],
  template: `<h1>Statistiques des recommandations</h1>
    @if (loading()) { <p class="muted">Chargement…</p> }
    @if (error()) { <div class="card"><p class="error" role="alert">{{ error() }}</p><button class="btn" type="button" (click)="load()">Réessayer</button></div> }
    <div class="grid wide"><app-stat-card label="Total" [value]="s()['total'] ?? 0" /><app-stat-card label="Acceptées" [value]="s()['accepted'] ?? 0" />
      <app-stat-card label="Rejetées" [value]="s()['rejected'] ?? 0" /><app-stat-card label="Taux d’acceptation" [value]="rate()" hint="parmi les réponses reçues" /></div>
    <div style="margin-top:1.2rem;max-width:480px"><app-chart-card title="Acceptées vs rejetées" type="doughnut" [labels]="labels" [data]="values()" /></div>`,
})
export class RecoStatsComponent {
  private api = inject(RecoApi);
  s = signal<Record<string, number | undefined>>({});
  loading = signal(false);
  error = signal('');
  labels = ['Acceptées', 'Rejetées'];
  values = computed(() => [this.s()['accepted'] ?? 0, this.s()['rejected'] ?? 0]);
  rate = computed(() => {
    const a = this.s()['accepted'] ?? 0, r = this.s()['rejected'] ?? 0;
    return a + r === 0 ? '—' : Math.round(100 * a / (a + r)) + ' %';
  });
  constructor() { this.load(); }
  load() {
    this.loading.set(true); this.error.set('');
    this.api.adminStats().pipe(timeout(20000)).subscribe({
      next: v => { this.s.set(v); this.loading.set(false); },
      error: e => { this.loading.set(false); this.error.set(loadErrorMessage(e)); },
    });
  }
}
