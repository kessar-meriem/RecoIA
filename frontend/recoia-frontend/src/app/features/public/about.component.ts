import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RevealDirective } from '../../shared/reveal.directive';
import { PublicHeaderComponent } from './public-header.component';

@Component({
  standalone: true,
  imports: [RouterLink, PublicHeaderComponent, RevealDirective],
  template: `
    <app-public-header />

    <!-- 1. Entete -->
    <section class="hero container">
      <div class="blob" aria-hidden="true"></div>
      <div class="hero-text">
        <p class="eyebrow">Présentation</p>
        <h1>Des lectures choisies pour vous, <span class="grad">avec leurs raisons.</span></h1>
        <p class="lead">RecoIA croise ce que racontent les livres, ce qu’aiment les lecteurs et ce qui fait l’unanimité, puis vous explique chaque suggestion.</p>
        <div class="row">
          <a class="btn" routerLink="/register">Créer mon compte</a>
          <a class="btn ghost" routerLink="/login">J’ai déjà un compte</a>
        </div>
      </div>
      <div class="shelf" aria-hidden="true">
        <div class="bk b1"><span></span><i></i><i class="s"></i></div>
        <div class="bk b2"><span></span><i></i><i class="s"></i></div>
        <div class="bk b3"><span></span><i></i><i class="s"></i></div>
        <div class="spark s1">✦</div><div class="spark s2">✦</div><div class="spark s3">✦</div>
      </div>
    </section>

    <!-- 2. Trois signaux -->
    <section class="container block">
      <h2 appReveal>Trois signaux, une seule recommandation</h2>
      <div class="grid wide cards">
        <article class="card signal" appReveal>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h6"/></svg>
          <h3>Le contenu</h3>
          <p>Titre, auteurs, genres et résumé : RecoIA repère les livres qui ressemblent à ceux que vous avez aimés.</p>
        </article>
        <article class="card signal" appReveal [revealDelay]="140">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.4a3.5 3.5 0 0 1 0 6.2M18 14.8c1.8.7 3 2.3 3.5 5.2"/></svg>
          <h3>Les lecteurs</h3>
          <p>Des profils appris à partir des notes de nombreux lecteurs : si vos goûts se recoupent, leurs coups de cœur deviennent des pistes.</p>
        </article>
        <article class="card signal" appReveal [revealDelay]="280">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>
          <h3>La popularité</h3>
          <p>Une note moyenne pondérée par le nombre d’avis : un livre très apprécié reste un bon départage.</p>
        </article>
      </div>
    </section>

    <!-- 3. Exemple chiffre -->
    <section class="container block">
      <div class="card demo" appReveal>
        <h2>Un exemple concret</h2>
        <p class="muted">Un lecteur a noté 5 étoiles « The Hunger Games ». Voici comment « Catching Fire » est évalué (valeurs mesurées sur le catalogue).</p>
        <div class="bars">
          @for (b of demo; track b.label) {
            <div class="bar-row">
              <span class="bar-label">{{ b.label }} <small>poids {{ b.weight }} %</small></span>
              <div class="bar"><span [style.--w]="b.value + '%'"></span></div>
              <span class="bar-val">{{ b.value }} %</span>
            </div>
          }
        </div>
        <p class="final">Score final <strong>80 %</strong> <small class="muted">= 45 % × 68 + 35 % × 100 + 20 % × 74</small></p>
      </div>
    </section>

    <!-- 4. Etapes -->
    <section class="container block">
      <h2 appReveal>En quatre étapes</h2>
      <ol class="steps">
        @for (s of steps; track s.title; let i = $index) {
          <li appReveal [revealDelay]="i * 120">
            <span class="num">{{ i + 1 }}</span>
            <div><h3>{{ s.title }}</h3><p>{{ s.text }}</p></div>
          </li>
        }
      </ol>
    </section>

    <!-- 5. FAQ -->
    <section class="container block">
      <h2 appReveal>Questions fréquentes</h2>
      <div class="faq">
        @for (q of faq; track q.q; let i = $index) {
          <details class="card" appReveal [revealDelay]="i * 100">
            <summary>{{ q.q }}</summary>
            <p>{{ q.a }}</p>
          </details>
        }
      </div>
    </section>

    <!-- 6. Appel a l'action -->
    <section class="container block">
      <div class="cta" appReveal>
        <h2>Prêt à trouver votre prochain livre ?</h2>
        <p>Créez votre compte en une minute et laissez-vous surprendre.</p>
        <a class="btn light" routerLink="/register">Commencer maintenant</a>
      </div>
    </section>`,
  styles: [`
    .eyebrow { text-transform: uppercase; letter-spacing: .14em; font-size: .78rem; color: var(--accent); font-weight: 600; margin: 0 0 .6rem; }
    .block { padding-top: 2.5rem; padding-bottom: .5rem; }
    h2 { font-size: clamp(1.5rem, 3vw, 2rem); }

    /* --- entete --- */
    .hero { position: relative; display: grid; grid-template-columns: 1.15fr .85fr; gap: 2rem; align-items: center; padding-top: 2.5rem; overflow: hidden; }
    .hero-text { position: relative; z-index: 1; animation: rise .8s ease both; }
    h1 { font-size: clamp(2rem, 4.6vw, 3.3rem); line-height: 1.1; margin: 0 0 1rem; }
    .grad { background: linear-gradient(90deg, var(--accent), #c026d3, var(--accent)); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: shimmer 6s linear infinite; }
    .lead { font-size: 1.12rem; color: var(--muted); max-width: 34rem; margin: 0 0 1.5rem; }
    .blob { position: absolute; width: 380px; height: 380px; right: 40px; top: 20px; border-radius: 50%; filter: blur(60px); opacity: .35;
            background: radial-gradient(circle at 30% 30%, #c4b5fd, transparent 60%), radial-gradient(circle at 70% 70%, #fbcfe8, transparent 60%); animation: drift 14s ease-in-out infinite alternate; }

    /* --- etagere de livres animee --- */
    .shelf { position: relative; height: 320px; z-index: 1; }
    .bk { position: absolute; width: 112px; height: 164px; border-radius: 6px 12px 12px 6px; box-shadow: 0 14px 28px rgba(20,33,61,.25); animation: float 6s ease-in-out infinite; overflow: hidden; }
    .bk span { position: absolute; left: 0; top: 0; bottom: 0; width: 12px; background: rgba(0,0,0,.22); }
    .bk i { position: absolute; left: 26px; right: 14px; top: 36px; height: 8px; border-radius: 4px; background: rgba(255,255,255,.85); }
    .bk i.s { top: 54px; right: 40px; height: 6px; background: rgba(255,255,255,.55); }
    .b1 { left: 4%;  top: 70px;  background: linear-gradient(145deg, #14213d, #3b4a78); transform: rotate(-8deg); }
    .b2 { left: 34%; top: 20px;  background: linear-gradient(145deg, #7c3aed, #c026d3); animation-delay: -2s; width: 124px; height: 182px; z-index: 2; }
    .b3 { left: 66%; top: 88px;  background: linear-gradient(145deg, #b45309, #f59e0b); transform: rotate(7deg); animation-delay: -4s; }
    .spark { position: absolute; color: var(--accent); opacity: .7; animation: twinkle 3s ease-in-out infinite; }
    .s1 { left: 12%; top: 18px; font-size: 1.2rem; } .s2 { right: 6%; top: 40px; font-size: .9rem; animation-delay: -1s; } .s3 { left: 52%; bottom: 14px; font-size: 1rem; animation-delay: -2s; }

    /* --- cartes des signaux --- */
    .cards { margin-top: 1.2rem; }
    .signal { transition: transform .25s ease, box-shadow .25s ease; }
    .signal:hover { transform: translateY(-6px); box-shadow: 0 14px 30px rgba(124,58,237,.18); }
    .signal svg { width: 40px; height: 40px; fill: none; stroke: var(--accent); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round;
                  background: var(--accent-soft); padding: 8px; border-radius: 12px; box-sizing: content-box; }
    .signal h3 { font-family: var(--serif); margin: .8rem 0 .3rem; }
    .signal p { margin: 0; color: var(--muted); }

    /* --- exemple --- */
    .demo h2 { margin-top: 0; }
    .bars { display: flex; flex-direction: column; gap: .9rem; margin: 1.2rem 0; }
    .bar-row { display: grid; grid-template-columns: 170px 1fr 52px; gap: .8rem; align-items: center; }
    .bar-label small { display: block; color: var(--muted); font-size: .75rem; }
    .bar { height: 12px; background: #ece6d6; border-radius: 8px; overflow: hidden; }
    .bar span { display: block; height: 100%; width: 0; border-radius: 8px; background: linear-gradient(90deg, var(--accent), #c026d3); transition: width 1.2s cubic-bezier(.2,.8,.2,1) .3s; }
    .demo.revealed .bar span { width: var(--w); }
    .bar-val { text-align: right; font-weight: 600; }
    .final { font-size: 1.15rem; margin: 0; } .final small { margin-left: .5rem; } .final strong { font-family: var(--serif); font-size: 1.6rem; color: var(--accent); }
    @media (max-width: 560px) { .bar-row { grid-template-columns: 1fr 52px; } .bar-label { grid-column: 1 / -1; } }

    /* --- etapes --- */
    .steps { list-style: none; margin: 1.2rem 0 0; padding: 0; display: grid; gap: 1rem; position: relative; }
    .steps li { display: flex; gap: 1rem; align-items: flex-start; }
    .steps h3 { margin: .1rem 0 .15rem; font-family: var(--serif); } .steps p { margin: 0; color: var(--muted); }
    .num { flex: 0 0 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; color: #fff;
           background: linear-gradient(135deg, var(--accent), #c026d3); box-shadow: 0 6px 14px rgba(124,58,237,.35); transform: scale(.6); transition: transform .5s cubic-bezier(.3,1.6,.5,1) .2s; }
    .steps li.revealed .num { transform: scale(1); }

    /* --- FAQ --- */
    .faq { display: grid; gap: .7rem; margin-top: 1rem; }
    details summary { cursor: pointer; font-weight: 600; list-style: none; display: flex; justify-content: space-between; gap: 1rem; }
    details summary::-webkit-details-marker { display: none; }
    details summary::after { content: '+'; color: var(--accent); font-size: 1.4rem; line-height: 1; transition: transform .25s ease; }
    details[open] summary::after { transform: rotate(45deg); }
    details p { margin: .7rem 0 0; color: var(--muted); animation: rise .35s ease both; }

    /* --- appel a l'action --- */
    .cta { text-align: center; padding: 2.4rem 1.2rem; border-radius: 18px; color: #fff; margin-bottom: 2rem;
           background: linear-gradient(120deg, #14213d, #4c1d95, #7c3aed, #14213d); background-size: 300% 100%; animation: flow 10s ease infinite; }
    .cta h2 { color: #fff; margin: 0 0 .4rem; } .cta p { margin: 0 0 1.2rem; opacity: .9; }
    .btn.light { background: #fff; color: var(--navy); border-color: #fff; } .btn.light:hover:not(:disabled) { background: var(--accent-soft); color: var(--navy); }

    @keyframes float { 0%,100% { translate: 0 0; } 50% { translate: 0 -14px; } }
    @keyframes twinkle { 0%,100% { opacity: .25; scale: .8; } 50% { opacity: .9; scale: 1.2; } }
    @keyframes drift { from { transform: translate(0,0) scale(1); } to { transform: translate(-40px, 30px) scale(1.15); } }
    @keyframes shimmer { to { background-position: 200% 0; } }
    @keyframes flow { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
    @keyframes rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
    @media (max-width: 800px) { .hero { grid-template-columns: 1fr; } .shelf { height: 260px; } }
  `],
})
export class AboutComponent {
  /** Exemple mesure sur le catalogue (voir docs/ai-algorithm.md) : 0,45x0,676 + 0,35x1,000 + 0,20x0,743 = 0,803. */
  demo = [
    { label: 'Contenu', weight: 45, value: 68 },
    { label: 'Lecteurs', weight: 35, value: 100 },
    { label: 'Popularité', weight: 20, value: 74 },
  ];
  steps = [
    { title: 'Créez votre profil', text: 'Choisissez vos centres d’intérêt : ils servent dès la première suggestion.' },
    { title: 'Notez et mettez en favori', text: 'Chaque note de 1 à 5 affine votre profil de lecteur.' },
    { title: 'Générez des suggestions', text: 'Dix livres que vous n’avez pas encore lus, classés par pertinence, chacun avec sa raison.' },
    { title: 'Dites ce que vous en pensez', text: '« Intéressé » ou « Pas pour moi » : vos retours ajustent les suggestions suivantes.' },
  ];
  faq = [
    { q: 'Pourquoi ce livre m’est-il proposé ?', a: 'Chaque suggestion affiche sa raison : le livre que vous avez aimé dont il est le plus proche, ou les genres qui correspondent à vos centres d’intérêt.' },
    { q: 'Que se passe-t-il si je n’ai encore rien noté ?', a: 'RecoIA s’appuie alors sur vos centres d’intérêt et sur la popularité des livres. Plus vous notez, plus les suggestions se personnalisent.' },
    { q: 'Que deviennent mes notes et mes favoris ?', a: 'Ils sont enregistrés dans la base de l’application et servent uniquement à calculer vos recommandations et les statistiques de l’administrateur.' },
    { q: 'Puis-je corriger une suggestion qui ne me plaît pas ?', a: 'Oui : « Pas pour moi » écarte ce livre et pénalise les livres très proches lors de la prochaine génération.' },
  ];
}
