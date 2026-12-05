import { Component, inject, signal } from '@angular/core';
import { BookApi, RecoApi } from '../../core/api.service';
import { errorMessage } from '../../core/interceptors';
import { Book, RecommendationDto } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { RecommendationCardComponent } from '../../shared/recommendation-card.component';

@Component({
  standalone: true,
  imports: [RecommendationCardComponent],
  template: `
    <div class="row spread"><h1>Mes recommandations</h1>
      <button class="btn" type="button" [disabled]="busy()" (click)="generate()">{{ busy() ? 'Calcul en cours…' : 'Générer de nouvelles suggestions' }}</button></div>
    @if (!items().length && !busy()) { <p class="muted">Aucune recommandation pour l’instant. Cliquez sur « Générer ».</p> }
    <div class="grid wide">
      @for (r of items(); track r.id) {
        <app-recommendation-card [reco]="r" [book]="books().get(r.bookId)" (accept)="send($event, 'ACCEPTED')" (reject)="send($event, 'REJECTED')" />
      }
    </div>`,
})
export class RecommendationsComponent {
  private api = inject(RecoApi); private bookApi = inject(BookApi); private toast = inject(ToastService);
  items = signal<RecommendationDto[]>([]); books = signal<Map<number, Book>>(new Map()); busy = signal(false);
  constructor() { this.load(); }

  private apply(list: RecommendationDto[]) {
    this.items.set(list);
    this.bookApi.batch(list.map(r => r.bookId)).subscribe(m => this.books.set(m));
  }
  load() { this.api.mine().subscribe({ next: l => this.apply(l), error: e => this.toast.error(errorMessage(e)) }); }
  generate() {
    this.busy.set(true);
    this.api.generate().subscribe({
      next: l => { this.busy.set(false); this.apply(l); this.toast.ok(`${l.length} suggestions générées.`); },
      error: e => { this.busy.set(false); this.toast.error(e.status === 503 ? 'Le moteur de recommandation est indisponible.' : errorMessage(e)); },
    });
  }
  send(r: RecommendationDto, d: 'ACCEPTED' | 'REJECTED') {
    this.api.feedback(r.id, d).subscribe({
      next: u => this.items.update(l => l.map(x => x.id === u.id ? u : x)),
      error: e => this.toast.error(errorMessage(e)),
    });
  }
}
