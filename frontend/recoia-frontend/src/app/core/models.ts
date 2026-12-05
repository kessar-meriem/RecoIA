export type Role = 'ADMIN' | 'STUDENT';
export interface AuthResponse { token: string; role: Role; userId: number; }
export interface Book {
  id: number; externalId?: number; title: string; authors: string; isbn?: string; description?: string;
  imageUrl?: string; publicationYear?: number; averageRating?: number; ratingsCount?: number; genres: string[];
}
export interface BookForm {
  title: string; authors: string; genres: string[]; isbn?: string | null; description?: string | null;
  imageUrl?: string | null; publicationYear?: number | null;
}
export interface Page<T> { content: T[]; totalElements: number; totalPages: number; number: number; size: number; }
export interface StudentProfile {
  id?: number; userId?: number; fullName: string; university?: string; fieldOfStudy?: string; level?: string;
  interests: string[];
}
export interface RatingDto { id: number; bookId: number; stars: number; }
export interface FavoriteDto { id: number; bookId: number; createdAt: string; }
export interface ConsultationDto { id: number; bookId: number; viewedAt: string; }
export type RecoStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';
export interface RecommendationDto {
  id: number; bookId: number; score: number; reason: string; status: RecoStatus; createdAt: string;
}
export interface ImportResult { imported: number; rejected: number; rejections: { line: number; reason: string }[]; }
export interface BookCount { bookId: number; title: string; count: number; }
export interface DayCount { day: string; recommendations: number; }
export interface Dashboard {
  totalStudents: number; totalBooks: number; pending: number; accepted: number; rejected: number;
  topConsulted: BookCount[]; topRecommended: BookCount[]; activityByDay: DayCount[];
}
