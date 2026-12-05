import { Component, inject, signal } from '@angular/core';
import { RecoApi } from '../../core/api.service';
import { Dashboard } from '../../core/models';
import { ChartCardComponent } from '../../shared/chart-card.component';
import { StatCardComponent } from '../../shared/stat-card.component';

@Component({
  standalone: true,
  imports: [StatCardComponent, ChartCardComponent],
  template: `
    <h1>Tableau de bord</h1>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (d(); as d) {
      <div class="grid wide">
        <app-stat-card label="Étudiants" [value]="d.totalStudents" />
        <app-stat-card label="Livres" [value]="d.totalBooks" />
        <app-stat-card label="Acceptées" [value]="d.accepted" />
        <app-stat-card label="Rejetées" [value]="d.rejected" />
      </div>
      <div class="grid wide" style="margin-top:1.2rem">
        <app-chart-card title="Livres les plus consultés" type="bar" [labels]="names(d.topConsulted)" [data]="counts(d.topConsulted)" />
        <app-chart-card title="Livres les plus recommandés" type="bar" [labels]="names(d.topRecommended)" [data]="counts(d.topRecommended)" />
        <app-chart-card title="Acceptées / rejetées / en attente" type="doughnut" [labels]="['Acceptées','Rejetées','En attente']" [data]="[d.accepted, d.rejected, d.pending]" />
        <app-chart-card title="Recommandations par jour" type="line" [labels]="days(d)" [data]="dayValues(d)" />
      </div>
    }`,
})
export class AdminDashboardComponent {
  d = signal<Dashboard | null>(null); error = signal('');
  constructor() {
    inject(RecoApi).dashboard().subscribe({ next: v => this.d.set(v), error: e => this.error.set(e.message ?? 'Chargement impossible') });
  }
  names(l: { title: string }[]) { return l.map(x => x.title); }
  counts(l: { count: number }[]) { return l.map(x => x.count); }
  days(d: Dashboard) { return d.activityByDay.map(x => x.day); }
  dayValues(d: Dashboard) { return d.activityByDay.map(x => x.recommendations); }
}
