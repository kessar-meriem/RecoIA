import { Component, ElementRef, OnChanges, OnDestroy, ViewChild, input } from '@angular/core';
import { Chart, ChartType, registerables } from 'chart.js';

Chart.register(...registerables);
const PALETTE = ['#7c3aed', '#14213d', '#c4b5fd', '#f59e0b', '#10b981', '#ef4444', '#64748b'];

@Component({
  selector: 'app-chart-card',
  standalone: true,
  template: `<div class="card"><h3>{{ title() }}</h3>
    @if (!labels().length) { <p class="muted">Aucune donnée à afficher.</p> }
    <div class="canvas-wrap" [hidden]="!labels().length"><canvas #canvas></canvas></div></div>`,
  styles: [`.canvas-wrap{position:relative;height:260px}h3{margin:0 0 .75rem;font-family:var(--serif)}`],
})
export class ChartCardComponent implements OnChanges, OnDestroy {
  title = input.required<string>();
  type = input<ChartType>('bar');
  labels = input<string[]>([]);
  data = input<number[]>([]);
  @ViewChild('canvas') canvas?: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;
  private lastSignature = '';

  ngOnChanges() {
    // Un parent peut fournir un NOUVEAU tableau a chaque cycle de detection (ex. labels="names(x)") :
    // sans cette comparaison par contenu, le graphique serait redessine en boucle et le navigateur gelerait.
    const signature = JSON.stringify([this.type(), this.title(), this.labels(), this.data()]);
    if (signature === this.lastSignature) return;
    this.lastSignature = signature;

    this.chart?.destroy();
    this.chart = undefined;
    if (!this.labels().length) return;
    queueMicrotask(() => {
      if (!this.canvas) return;
      const round = this.type() === 'doughnut' || this.type() === 'pie';
      this.chart = new Chart(this.canvas.nativeElement, {
        type: this.type(),
        data: { labels: this.labels(), datasets: [{ data: this.data(), label: this.title(),
          backgroundColor: round ? PALETTE : PALETTE[0], borderColor: PALETTE[0], tension: .25 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: round } } },
      });
    });
  }
  ngOnDestroy() { this.chart?.destroy(); }
}
