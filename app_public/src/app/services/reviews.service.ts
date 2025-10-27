import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Review {
  _id: string;
  title: string;
  content: string;
  rating: number;
  author: string;
  authorName: string;
  isAnonymous: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
  moderatedBy?: string;
  moderatedAt?: string;
  moderationNote?: string;
}

export interface ReviewsResponse {
  reviews: Review[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalReviews: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ReviewStats {
  totalReviews: number;
  averageRating: number;
  approvedReviews: number;
  pendingReviews: number;
  ratingDistribution: { [key: string]: number };
}

@Injectable({ providedIn: 'root' })
export class ReviewsService {
  private apiUrl = 'http://localhost:3001/api';

  constructor(private http: HttpClient) {}

  // Public methods
  getReviews(page = 1, limit = 10, rating?: number, sortBy = 'createdAt'): Observable<ReviewsResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('sortBy', sortBy);
    
    if (rating) {
      params = params.set('rating', rating.toString());
    }

    return this.http.get<ReviewsResponse>(`${this.apiUrl}/reviews`, { params });
  }

  getReview(id: string): Observable<Review> {
    return this.http.get<Review>(`${this.apiUrl}/reviews/${id}`);
  }

  getReviewStats(): Observable<ReviewStats> {
    return this.http.get<ReviewStats>(`${this.apiUrl}/reviews/stats`);
  }

  // User methods (require authentication)
  createReview(reviewData: {
    title: string;
    content: string;
    rating: number;
    isAnonymous?: boolean;
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}/reviews`, reviewData);
  }

  updateReview(id: string, reviewData: {
    title?: string;
    content?: string;
    rating?: number;
    isAnonymous?: boolean;
  }): Observable<any> {
    return this.http.put(`${this.apiUrl}/reviews/${id}`, reviewData);
  }

  deleteReview(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/reviews/${id}`);
  }

  getUserReviews(): Observable<Review[]> {
    return this.http.get<Review[]>(`${this.apiUrl}/user/reviews`);
  }

  // Admin methods
  getAdminReviews(page = 1, limit = 20, status = 'all'): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('status', status);

    return this.http.get(`${this.apiUrl}/admin/reviews`, { params });
  }

  moderateReview(id: string, status: 'approved' | 'rejected', note = ''): Observable<any> {
    return this.http.patch(`${this.apiUrl}/admin/reviews/${id}/moderate`, { status, note });
  }
}
