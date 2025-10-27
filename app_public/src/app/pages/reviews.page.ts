import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ReviewsService, Review, ReviewStats } from '../services/reviews.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-reviews',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="reviews-page">
      <!-- Header Section -->
      <div class="hero-section">
        <div class="container">
          <h1>Community Reviews</h1>
          <p>Share your experience and read what others have to say about our platform</p>
          <div class="stats-row" *ngIf="stats">
            <div class="stat-item">
              <span class="stat-number">{{ stats.totalReviews }}</span>
              <span class="stat-label">Total Reviews</span>
            </div>
            <div class="stat-item">
              <span class="stat-number">{{ stats.averageRating | number:'1.1-1' }}</span>
              <span class="stat-label">Average Rating</span>
            </div>
            <div class="stat-item">
              <span class="stat-number">{{ stats.approvedReviews }}</span>
              <span class="stat-label">Published Reviews</span>
            </div>
          </div>
        </div>
      </div>

      <div class="container">
        <!-- Action Bar -->
        <div class="action-bar">
          <div class="filters">
            <select [(ngModel)]="selectedRating" (change)="onFilterChange()" class="filter-select">
              <option value="">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
            
            <select [(ngModel)]="sortBy" (change)="onFilterChange()" class="filter-select">
              <option value="createdAt">Newest First</option>
              <option value="rating">Highest Rating</option>
              <option value="helpfulVotes">Most Helpful</option>
            </select>
          </div>
          
          <div class="actions">
            <button 
              (click)="refreshReviews()" 
              class="btn btn-outline"
              [disabled]="loading">
              {{ loading ? 'Loading...' : 'Refresh' }}
            </button>
            <button 
              *ngIf="authService.isLoggedIn()" 
              (click)="showCreateForm = true" 
              class="btn btn-primary">
              Write a Review
            </button>
            <button 
              *ngIf="!authService.isLoggedIn()" 
              (click)="router.navigate(['/login'])" 
              class="btn btn-outline">
              Login to Review
            </button>
          </div>
        </div>

        <!-- Create Review Form -->
        <div *ngIf="showCreateForm" class="create-form-overlay">
          <div class="create-form">
            <div class="form-header">
              <h3>Write a Review</h3>
              <button (click)="cancelCreate()" class="close-btn">&times;</button>
            </div>
            
            <form (ngSubmit)="createReview()" #reviewForm="ngForm">
              <div class="form-group">
                <label for="title">Title *</label>
                <input 
                  type="text" 
                  id="title" 
                  [(ngModel)]="newReview.title" 
                  name="title" 
                  required 
                  maxlength="200"
                  class="form-control">
              </div>
              
              <div class="form-group">
                <label for="rating">Rating *</label>
                <div class="rating-input">
                  <span 
                    *ngFor="let star of [1,2,3,4,5]" 
                    (click)="newReview.rating = star"
                    (mouseenter)="hoverRating = star"
                    (mouseleave)="hoverRating = 0"
                    class="star"
                    [class.active]="star <= (hoverRating || newReview.rating)"
                    [class.hover]="star <= hoverRating">
                    ★
                  </span>
                  <span class="rating-text" *ngIf="newReview.rating">
                    {{ getRatingText(newReview.rating) }}
                  </span>
                </div>
              </div>
              
              <div class="form-group">
                <label for="content">Your Review *</label>
                <textarea 
                  id="content" 
                  [(ngModel)]="newReview.content" 
                  name="content" 
                  required 
                  maxlength="2000"
                  rows="5"
                  class="form-control"
                  placeholder="Share your experience with our platform..."></textarea>
                <div class="character-count">
                  {{ newReview.content.length }}/2000 characters
                </div>
              </div>
              
              <div class="form-group">
                <label class="checkbox-label">
                  <input 
                    type="checkbox" 
                    [(ngModel)]="newReview.isAnonymous" 
                    name="isAnonymous">
                  Post anonymously
                </label>
              </div>
              
              <div class="form-actions">
                <button type="button" (click)="cancelCreate()" class="btn btn-outline">Cancel</button>
                <button 
                  type="submit" 
                  [disabled]="!reviewForm.valid || isSubmitting || !newReview.rating || !newReview.title.trim() || !newReview.content.trim()"
                  class="btn btn-primary">
                  {{ isSubmitting ? 'Submitting...' : 'Submit Review' }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- Reviews List -->
        <div class="reviews-list">
          <div *ngIf="loading" class="loading">
            <span>Loading reviews...</span>
          </div>
          
          <div *ngIf="!loading && reviews.length === 0" class="no-reviews">
            <h3>{{ getNoReviewsTitle() }}</h3>
            <p>{{ getNoReviewsMessage() }}</p>
            <button 
              *ngIf="authService.isLoggedIn() && !selectedRating" 
              (click)="showCreateForm = true" 
              class="btn btn-primary">
              Write the First Review
            </button>
            <button 
              *ngIf="selectedRating" 
              (click)="clearFilters()" 
              class="btn btn-outline">
              Clear Filters
            </button>
          </div>
          
          <div *ngFor="let review of reviews" class="review-card">
            <div class="review-header">
              <div class="author-info">
                <span class="author-name">{{ review.authorName || 'Anonymous' }}</span>
                <span class="review-date">{{ formatDate(review.createdAt) }}</span>
              </div>
              <div class="rating">
                <span *ngFor="let star of [1,2,3,4,5]" 
                      class="star" 
                      [class.active]="star <= review.rating">★</span>
              </div>
            </div>
            
            <h4 class="review-title">{{ review.title }}</h4>
            <p class="review-content">{{ review.content }}</p>
            
            <div class="review-footer">
              <span class="helpful-votes" *ngIf="review.helpfulVotes > 0">
                {{ review.helpfulVotes }} people found this helpful
              </span>
            </div>
          </div>
        </div>

        <!-- Pagination -->
        <div *ngIf="pagination && pagination.totalPages > 1" class="pagination">
          <button 
            (click)="loadPage(pagination.currentPage - 1)" 
            [disabled]="!pagination.hasPrev"
            class="btn btn-outline">
            Previous
          </button>
          
          <span class="page-info">
            Page {{ pagination.currentPage }} of {{ pagination.totalPages }}
          </span>
          
          <button 
            (click)="loadPage(pagination.currentPage + 1)" 
            [disabled]="!pagination.hasNext"
            class="btn btn-outline">
            Next
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .reviews-page {
      min-height: 100vh;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding-bottom: 2rem;
    }

    .hero-section {
      background: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(10px);
      padding: 4rem 0 6rem 0;
      text-align: center;
      color: white;
      position: relative;
      z-index: 1;
    }

    .hero-section h1 {
      font-size: 3rem;
      margin-bottom: 1rem;
      font-weight: 700;
    }

    .hero-section p {
      font-size: 1.2rem;
      margin-bottom: 2rem;
      opacity: 0.9;
    }

    .stats-row {
      display: flex;
      justify-content: center;
      gap: 3rem;
      margin-top: 2rem;
    }

    .stat-item {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .stat-number {
      font-size: 2.5rem;
      font-weight: 700;
      color: #ffd700;
    }

    .stat-label {
      font-size: 0.9rem;
      opacity: 0.8;
      margin-top: 0.5rem;
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 2rem;
    }

    .action-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: white;
      margin: 2rem 0;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
      padding: 2rem;
      position: relative;
      z-index: 10;
    }

    .filters {
      display: flex;
      gap: 1rem;
    }

    .filter-select {
      padding: 0.75rem 1rem;
      border: 2px solid #e2e8f0;
      border-radius: 8px;
      background: white;
      font-size: 0.9rem;
    }

    .actions {
      display: flex;
      gap: 1rem;
    }

    .btn {
      padding: 0.75rem 1.5rem;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      text-decoration: none;
      display: inline-block;
    }

    .btn-primary {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }

    .btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
    }

    .btn-outline {
      background: transparent;
      color: #667eea;
      border: 2px solid #667eea;
    }

    .btn-outline:hover {
      background: #667eea;
      color: white;
    }

    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .create-form-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }

    .create-form {
      background: white;
      border-radius: 12px;
      padding: 2rem;
      width: 90%;
      max-width: 600px;
      max-height: 90vh;
      overflow-y: auto;
    }

    .form-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 2rem;
      cursor: pointer;
      color: #666;
    }

    .form-group {
      margin-bottom: 1.5rem;
    }

    .form-group label {
      display: block;
      margin-bottom: 0.5rem;
      font-weight: 600;
      color: #333;
    }

    .form-control {
      width: 100%;
      padding: 0.75rem;
      border: 2px solid #e2e8f0;
      border-radius: 8px;
      font-size: 1rem;
    }

    .form-control:focus {
      outline: none;
      border-color: #667eea;
    }

    .rating-input {
      display: flex;
      gap: 0.25rem;
    }

    .star {
      font-size: 2rem;
      color: #ddd;
      cursor: pointer;
      transition: color 0.2s;
    }

    .star.active {
      color: #ffd700;
    }

    .star.hover {
      color: #ffed4e;
    }

    .rating-text {
      margin-left: 1rem;
      font-weight: 600;
      color: #667eea;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      cursor: pointer;
    }

    .character-count {
      font-size: 0.875rem;
      color: #666;
      text-align: right;
      margin-top: 0.25rem;
    }

    .form-actions {
      display: flex;
      gap: 1rem;
      justify-content: flex-end;
      margin-top: 2rem;
    }

    .reviews-list {
      background: white;
      border-radius: 12px;
      padding: 2rem;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
      margin-top: 2rem;
      position: relative;
      z-index: 5;
    }

    .loading {
      text-align: center;
      padding: 3rem;
      color: #666;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1rem;
    }

    .loading::after {
      content: '';
      width: 40px;
      height: 40px;
      border: 4px solid #f3f4f6;
      border-top: 4px solid #667eea;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .no-reviews {
      text-align: center;
      padding: 3rem;
      color: #666;
    }

    .no-reviews h3 {
      color: #333;
      margin-bottom: 1rem;
    }

    .review-card {
      border-bottom: 1px solid #e2e8f0;
      padding: 2rem 0;
    }

    .review-card:last-child {
      border-bottom: none;
    }

    .review-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }

    .author-name {
      font-weight: 600;
      color: #333;
    }

    .review-date {
      color: #666;
      font-size: 0.9rem;
      margin-left: 1rem;
    }

    .rating .star {
      font-size: 1.2rem;
      margin-right: 0.1rem;
    }

    .review-title {
      font-size: 1.3rem;
      font-weight: 600;
      margin-bottom: 0.75rem;
      color: #333;
    }

    .review-content {
      color: #666;
      line-height: 1.6;
      margin-bottom: 1rem;
    }

    .review-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .helpful-votes {
      color: #666;
      font-size: 0.9rem;
    }

    .pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 2rem;
      margin-top: 2rem;
      padding: 2rem;
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
      position: relative;
      z-index: 5;
    }

    .page-info {
      font-weight: 600;
      color: #333;
    }

    @media (max-width: 768px) {
      .hero-section h1 {
        font-size: 2rem;
      }

      .stats-row {
        flex-direction: column;
        gap: 1rem;
      }

      .action-bar {
        flex-direction: column;
        gap: 1rem;
        align-items: stretch;
      }

      .filters {
        justify-content: center;
      }

      .create-form {
        width: 95%;
        margin: 1rem;
      }

      .review-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 0.5rem;
      }

      .pagination {
        flex-direction: column;
        gap: 1rem;
      }
    }
  `]
})
export class ReviewsPage implements OnInit {
  reviews: Review[] = [];
  stats: ReviewStats | null = null;
  pagination: any = null;
  loading = false;
  showCreateForm = false;
  isSubmitting = false;
  
  selectedRating = '';
  sortBy = 'createdAt';
  currentPage = 1;
  hoverRating = 0;
  
  newReview = {
    title: '',
    content: '',
    rating: 0,
    isAnonymous: false
  };

  constructor(
    private reviewsService: ReviewsService,
    public authService: AuthService,
    public router: Router
  ) {}

  ngOnInit() {
    this.loadReviews();
    this.loadStats();
  }

  loadReviews() {
    this.loading = true;
    const rating = this.selectedRating ? parseInt(this.selectedRating) : undefined;
    
    this.reviewsService.getReviews(this.currentPage, 10, rating, this.sortBy)
      .subscribe({
        next: (response) => {
          this.reviews = response.reviews || [];
          this.pagination = response.pagination;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading reviews:', error);
          this.reviews = [];
          this.loading = false;
          // Show user-friendly error message
          alert('Failed to load reviews. Please try again later.');
        }
      });
  }

  loadStats() {
    this.reviewsService.getReviewStats().subscribe({
      next: (stats) => {
        this.stats = stats;
      },
      error: (error) => {
        console.error('Error loading stats:', error);
        // Set default stats if loading fails
        this.stats = {
          totalReviews: 0,
          averageRating: 0,
          approvedReviews: 0,
          pendingReviews: 0,
          ratingDistribution: {}
        };
      }
    });
  }

  onFilterChange() {
    this.currentPage = 1;
    this.loadReviews();
  }

  loadPage(page: number) {
    this.currentPage = page;
    this.loadReviews();
  }

  createReview() {
    if (!this.newReview.title.trim() || !this.newReview.content.trim() || !this.newReview.rating) {
      alert('Please fill in all required fields.');
      return;
    }

    if (this.newReview.rating < 1 || this.newReview.rating > 5) {
      alert('Please select a rating between 1 and 5 stars.');
      return;
    }

    this.isSubmitting = true;
    this.reviewsService.createReview(this.newReview).subscribe({
      next: (response) => {
        alert('Review submitted for moderation! It will be visible once approved.');
        this.cancelCreate();
        this.loadStats();
        this.isSubmitting = false;
      },
      error: (error) => {
        console.error('Error creating review:', error);
        const errorMessage = error.error?.message || 'Failed to submit review. Please try again.';
        alert(errorMessage);
        this.isSubmitting = false;
      }
    });
  }

  cancelCreate() {
    this.showCreateForm = false;
    this.hoverRating = 0;
    this.newReview = {
      title: '',
      content: '',
      rating: 0,
      isAnonymous: false
    };
  }

  formatDate(dateString: string): string {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid date';
    }
  }

  getRatingText(rating: number): string {
    const ratingTexts = {
      1: 'Poor',
      2: 'Fair', 
      3: 'Good',
      4: 'Very Good',
      5: 'Excellent'
    };
    return ratingTexts[rating as keyof typeof ratingTexts] || '';
  }

  getNoReviewsTitle(): string {
    if (this.selectedRating) {
      return `No ${this.selectedRating}-star reviews found`;
    }
    return 'No reviews yet';
  }

  getNoReviewsMessage(): string {
    if (this.selectedRating) {
      return 'Try adjusting your filters or check back later.';
    }
    return 'Be the first to share your experience!';
  }

  clearFilters(): void {
    this.selectedRating = '';
    this.sortBy = 'createdAt';
    this.currentPage = 1;
    this.loadReviews();
  }

  refreshReviews(): void {
    this.loadReviews();
    this.loadStats();
  }
}
