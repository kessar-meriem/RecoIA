import { Directive, ElementRef, OnDestroy, OnInit, inject, input } from '@angular/core';

/** Fait apparaitre l'element (fondu + glissement) quand il entre dans l'ecran. Styles : classes .reveal / .revealed dans styles.scss. */
@Directive({ selector: '[appReveal]', standalone: true })
export class RevealDirective implements OnInit, OnDestroy {
  revealDelay = input(0);                       // retard en ms, pour echelonner plusieurs elements
  private node = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private observer?: IntersectionObserver;

  ngOnInit() {
    this.node.classList.add('reveal');
    this.node.style.setProperty('--d', `${this.revealDelay()}ms`);
    if (typeof IntersectionObserver === 'undefined') { this.node.classList.add('revealed'); return; }
    this.observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { this.node.classList.add('revealed'); this.observer?.disconnect(); }
    }, { threshold: 0.15 });
    this.observer.observe(this.node);
  }
  ngOnDestroy() { this.observer?.disconnect(); }
}