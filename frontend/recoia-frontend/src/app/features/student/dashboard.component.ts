import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, of, catchError } from 'rxjs';
import { InteractionApi, RecoApi, StudentApi } from '../../core/api.service';
import { StudentProfile } from '../../core/models';
import { StatCardComponent } from '../../shared/stat-card.component';

@Component({
  standalone: true,
  imports: [StatCardComponent, RouterLink],
  template: `
    <h1>Bonjour{{ profile()?.fullName ? ', ' + profile()!.fullName : '' }}</h1>
    @if (loaded() && !profile()) {
      <div class="card"><p>Complétez votre profil et choisissez vos centres d’intérêt pour obtenir de meilleures recommandations.</p>
        <a class="btn" routerLink="/app/profile">Compléter mon profil</a></div>
    }
    <div class="grid wide" style="margin-top:1rem">
      <app-stat-card label="Livres notés" [value]="ratings()" />
      <app-stat-card label="Favoris" [value]="favorites()" />
      <app-stat-card label="Recommandations en attente" [value]="pending()" />
    </div>
    <p style="margin-top:1.5rem"><a class="btn" routerLink="/app/recommendations">Voir mes recommandations</a></p>`,
})
export class DashboardComponent {
  profile = signal<StudentProfile | null>(null);
  ratings = signal(0); favorites = signal(0); pending = signal(0); loaded = signal(false);

  constructor() {
    const s = inject(StudentApi), i = inject(InteractionApi), r = inject(RecoApi);
    forkJoin({
      p: s.me().pipe(catchError(() => of(null))), rt: i.ratings(), f: i.favorites(), rc: r.mine().pipe(catchError(() => of([]))),
    }).subscribe(v => {
      this.profile.set(v.p); this.ratings.set(v.rt.length); this.favorites.set(v.f.length);
      this.pending.set(v.rc.filter(x => x.status === 'PENDING').length); this.loaded.set(true);
    });
  }
}
