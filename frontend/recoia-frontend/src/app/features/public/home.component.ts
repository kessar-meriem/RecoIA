import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PublicHeaderComponent } from './public-header.component';

@Component({
  standalone: true,
  imports: [RouterLink, PublicHeaderComponent],
  template: `<app-public-header />
    <section class="container hero">
      <h1>Le prochain livre qui vous ressemble.</h1>
      <p class="lead">RecoIA combine le contenu des livres, les goûts des lecteurs et leur popularité pour vous proposer des lectures pertinentes, avec une explication à chaque suggestion.</p>
      <div class="row"><a class="btn" routerLink="/register">Commencer</a><a class="btn ghost" routerLink="/about">Comment ça marche ?</a></div>
    </section>`,
  styles: [`.hero{padding-top:4rem;max-width:760px}h1{font-size:clamp(2rem,5vw,3.4rem);line-height:1.1}.lead{font-size:1.15rem;color:var(--muted)}
    .hero{animation:fade .5s ease}@keyframes fade{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}`],
})
export class HomeComponent {}
