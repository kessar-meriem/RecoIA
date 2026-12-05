import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Book } from '../core/models';
import { BookCardComponent, PLACEHOLDER } from './book-card.component';
import { ConfirmDialogComponent } from './confirm-dialog.component';
import { MAX_CSV_BYTES, validateCsv } from './csv-import-panel.component';
import { PaginationComponent } from './pagination.component';
import { RatingStarsComponent } from './rating-stars.component';
import { RecommendationCardComponent } from './recommendation-card.component';

const book: Book = { id: 3, title: 'Dune', authors: 'Frank Herbert', genres: ['sf', 'adventure', 'classics', 'x'], averageRating: 4.25 };

describe('RatingStarsComponent', () => {
  it('emet la note cliquee et colore les etoiles', () => {
    const f = TestBed.createComponent(RatingStarsComponent);
    f.componentRef.setInput('value', 3);
    f.detectChanges();
    const stars = f.nativeElement.querySelectorAll('.star');
    expect(stars.length).toBe(5);
    expect(f.nativeElement.querySelectorAll('.star.on').length).toBe(3);
    let got = 0; f.componentInstance.rated.subscribe(n => got = n);
    (stars[4] as HTMLButtonElement).click();
    expect(got).toBe(5);
  });
  it('mode lecture seule : boutons desactives', () => {
    const f = TestBed.createComponent(RatingStarsComponent);
    f.componentRef.setInput('readonly', true); f.detectChanges();
    expect((f.nativeElement.querySelector('.star') as HTMLButtonElement).disabled).toBeTrue();
  });
});

describe('PaginationComponent', () => {
  it('masque la pagination pour une seule page et bloque les bornes', () => {
    const f = TestBed.createComponent(PaginationComponent);
    f.componentRef.setInput('totalPages', 1); f.detectChanges();
    expect(f.nativeElement.querySelector('nav')).toBeNull();
    f.componentRef.setInput('totalPages', 3); f.componentRef.setInput('page', 0); f.detectChanges();
    const [prev, next] = Array.from<HTMLButtonElement>(f.nativeElement.querySelectorAll('button'));
    expect(prev.disabled).toBeTrue(); expect(next.disabled).toBeFalse();
    let page = -1; f.componentInstance.pageChange.subscribe(p => page = p);
    next.click(); expect(page).toBe(1);
  });
});

describe('BookCardComponent', () => {
  let f: ComponentFixture<BookCardComponent>;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    f = TestBed.createComponent(BookCardComponent);
    f.componentRef.setInput('book', { ...book, imageUrl: 'https://img.invalide/x.jpg' });
    f.detectChanges();
  });
  it('affiche titre, auteur et au plus 3 genres', () => {
    const t = f.nativeElement.textContent;
    expect(t).toContain('Dune'); expect(t).toContain('Frank Herbert');
    expect(f.nativeElement.querySelectorAll('.chip').length).toBe(3);
  });
  it('remplace une couverture cassee par l image de remplacement (une seule fois)', () => {
    const img = f.nativeElement.querySelector('img') as HTMLImageElement;
    img.dispatchEvent(new Event('error'));
    expect(img.src).toBe(PLACEHOLDER);
    img.dispatchEvent(new Event('error'));
    expect(img.src).toBe(PLACEHOLDER);
  });
  it('emet le livre au clic sur favori', () => {
    let got: Book | null = null; f.componentInstance.favoriteToggled.subscribe(b => got = b);
    (f.nativeElement.querySelector('.fav') as HTMLButtonElement).click();
    expect(got!.id).toBe(3);
  });
});

describe('RecommendationCardComponent', () => {
  it('affiche pertinence, raison et boutons uniquement pour PENDING', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(RecommendationCardComponent);
    const reco = { id: 1, bookId: 3, score: 0.734, reason: 'Similaire à « X »', status: 'PENDING' as const, createdAt: '' };
    f.componentRef.setInput('reco', reco); f.componentRef.setInput('book', book); f.detectChanges();
    expect(f.nativeElement.textContent).toContain('73 %');
    expect(f.nativeElement.querySelectorAll('.actions button').length).toBe(2);
    f.componentRef.setInput('reco', { ...reco, status: 'ACCEPTED' }); f.detectChanges();
    expect(f.nativeElement.querySelectorAll('.actions button').length).toBe(0);
    expect(f.nativeElement.textContent).toContain('Accepté');
  });
});

describe('validateCsv', () => {
  const file = (name: string, size: number) => new File([new Uint8Array(size)], name);
  it('accepte un csv valide', () => expect(validateCsv(file('livres.CSV', 10))).toBeNull());
  it('refuse une mauvaise extension', () => expect(validateCsv(file('livres.exe', 10))).toContain('.csv'));
  it('refuse un fichier vide', () => expect(validateCsv(file('a.csv', 0))).toContain('vide'));
  it('refuse un fichier trop gros', () => expect(validateCsv(file('a.csv', MAX_CSV_BYTES + 1))).toContain('5 Mo'));
  it('refuse l absence de fichier', () => expect(validateCsv(null)).not.toBeNull());
});

@Component({ standalone: true, imports: [ConfirmDialogComponent], template: `<app-confirm-dialog [open]="open" (confirmed)="ok = true" (cancelled)="open = false" />` })
class HostComponent { open = true; ok = false; }

describe('ConfirmDialogComponent', () => {
  it('confirme et annule', () => {
    const f = TestBed.createComponent(HostComponent); f.detectChanges();
    const btns = f.nativeElement.querySelectorAll('button');
    btns[1].click(); expect(f.componentInstance.ok).toBeTrue();
    btns[0].click(); f.detectChanges();
    expect(f.nativeElement.querySelector('[role=alertdialog]')).toBeNull();
  });
});
