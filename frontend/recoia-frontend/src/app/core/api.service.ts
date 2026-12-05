import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  Book, BookForm, ConsultationDto, Dashboard, FavoriteDto, ImportResult, Page, RatingDto, RecommendationDto,
  StudentProfile,
} from './models';

@Injectable({ providedIn: 'root' })
export class BookApi {
  private http = inject(HttpClient);
  search(q: string, genre: string, page: number, size = 12): Observable<Page<Book>> {
    let p = new HttpParams().set('page', page).set('size', size);
    if (q) p = p.set('q', q);
    if (genre) p = p.set('genre', genre);
    return this.http.get<Page<Book>>('/api/books', { params: p });
  }
  get(id: number) { return this.http.get<Book>(`/api/books/${id}`); }
  genres() { return this.http.get<string[]>('/api/books/genres'); }
  batch(ids: number[]): Observable<Map<number, Book>> {
    if (!ids.length) return new Observable(s => { s.next(new Map()); s.complete(); });
    return this.http.get<Book[]>('/api/books/batch', { params: { ids: ids.join(',') } })
      .pipe(map(list => new Map(list.map(b => [b.id, b] as [number, Book]))));
  }
  create(b: BookForm) { return this.http.post<Book>('/api/admin/books', b); }
  update(id: number, b: BookForm) { return this.http.put<Book>(`/api/admin/books/${id}`, b); }
  remove(id: number) { return this.http.delete<void>(`/api/admin/books/${id}`); }
  importCsv(file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return this.http.post<ImportResult>('/api/admin/books/import', fd);
  }
}

@Injectable({ providedIn: 'root' })
export class StudentApi {
  private http = inject(HttpClient);
  me() { return this.http.get<StudentProfile>('/api/students/me'); }
  save(p: Omit<StudentProfile, 'id' | 'userId'>) { return this.http.put<StudentProfile>('/api/students/me', p); }
  list(page: number, size = 20) {
    return this.http.get<Page<StudentProfile>>('/api/admin/students', { params: { page, size } });
  }
}

@Injectable({ providedIn: 'root' })
export class InteractionApi {
  private http = inject(HttpClient);
  ratings() { return this.http.get<RatingDto[]>('/api/interactions/ratings/me'); }
  rate(bookId: number, stars: number) { return this.http.put<RatingDto>('/api/interactions/ratings', { bookId, stars }); }
  favorites() { return this.http.get<FavoriteDto[]>('/api/interactions/favorites/me'); }
  addFavorite(bookId: number): Observable<unknown> { return this.http.post<FavoriteDto>(`/api/interactions/favorites/${bookId}`, {}); }
  removeFavorite(bookId: number): Observable<unknown> { return this.http.delete<void>(`/api/interactions/favorites/${bookId}`); }
  history() { return this.http.get<ConsultationDto[]>('/api/interactions/consultations/me'); }
  consult(bookId: number) { return this.http.post<ConsultationDto>(`/api/interactions/consultations/${bookId}`, {}); }
  adminStats() { return this.http.get<Record<string, number>>('/api/admin/interactions/stats'); }
}

@Injectable({ providedIn: 'root' })
export class RecoApi {
  private http = inject(HttpClient);
  mine() { return this.http.get<RecommendationDto[]>('/api/recommendations/me'); }
  generate() { return this.http.post<RecommendationDto[]>('/api/recommendations/generate', {}); }
  feedback(id: number, decision: 'ACCEPTED' | 'REJECTED') {
    return this.http.post<RecommendationDto>(`/api/recommendations/${id}/feedback`, { decision });
  }
  adminStats() { return this.http.get<Record<string, number>>('/api/admin/recommendations/stats'); }
  dashboard(): Observable<Dashboard> {
    const query = `{ dashboard { totalStudents totalBooks pending accepted rejected
      topConsulted { bookId title count } topRecommended { bookId title count }
      activityByDay { day recommendations } } }`;
    return this.http.post<{ data?: { dashboard: Dashboard }; errors?: { message: string }[] }>(
      '/api/admin/graphql', { query }).pipe(map(r => {
        if (r.errors?.length || !r.data) throw new Error(r.errors?.[0]?.message ?? 'Réponse GraphQL vide');
        return r.data.dashboard;
      }));
  }
}
