import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminService, DashboardStats, User } from '../services/admin.service';
import { ReviewsService, Review } from '../services/reviews.service';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-dashboard">
      <!-- Header -->
      <div class="admin-header">
        <div class="container">
          <h1>Admin Dashboard</h1>
          <p>Manage users, reviews, and monitor platform activity</p>
        </div>
      </div>

      <div class="container">
        <!-- Stats Overview -->
        <div class="stats-grid" *ngIf="stats">
          <div class="stat-card">
            <div class="stat-icon">👥</div>
            <div class="stat-content">
              <h3>{{ stats.users.totalUsers }}</h3>
              <p>Total Users</p>
              <small>{{ stats.users.activeUsers }} active</small>
            </div>
          </div>
          
          <div class="stat-card">
            <div class="stat-icon">💬</div>
            <div class="stat-content">
              <h3>{{ stats.debates.totalDebates }}</h3>
              <p>Total Debates</p>
              <small>{{ stats.debates.activeDebates }} active</small>
            </div>
          </div>
          
          <div class="stat-card">
            <div class="stat-icon">⭐</div>
            <div class="stat-content">
              <h3>{{ stats.reviews.totalReviews }}</h3>
              <p>Total Reviews</p>
              <small>{{ stats.reviews.pendingReviews }} pending</small>
            </div>
          </div>
          
          <div class="stat-card">
            <div class="stat-icon">📈</div>
            <div class="stat-content">
              <h3>{{ stats.recentActivity.newUsers + stats.recentActivity.newDebates + stats.recentActivity.newReviews }}</h3>
              <p>Recent Activity</p>
              <small>Last 30 days</small>
            </div>
          </div>
        </div>

        <!-- Navigation Tabs -->
        <div class="admin-tabs">
          <button 
            *ngFor="let tab of tabs" 
            (click)="switchTab(tab.id)"
            [class.active]="activeTab === tab.id"
            class="tab-btn">
            {{ tab.label }}
            <span *ngIf="tab.badge" class="badge">{{ tab.badge }}</span>
          </button>
        </div>

        <!-- Users Management -->
        <div *ngIf="activeTab === 'users'" class="tab-content">
          <div class="section-header">
            <h2>User Management</h2>
            <div class="filters">
              <input 
                type="text" 
                [(ngModel)]="userSearch" 
                (input)="searchUsers()"
                placeholder="Search users..."
                class="search-input">
              <select [(ngModel)]="userRoleFilter" (change)="filterUsers()" class="filter-select">
                <option value="all">All Roles</option>
                <option value="user">Users</option>
                <option value="admin">Admins</option>
              </select>
              <select [(ngModel)]="userStatusFilter" (change)="filterUsers()" class="filter-select">
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div class="users-table" *ngIf="users.length > 0">
            <div class="table-header">
              <div class="col">User</div>
              <div class="col">Role</div>
              <div class="col">Status</div>
              <div class="col">Joined</div>
              <div class="col">Actions</div>
            </div>
            
            <div *ngFor="let user of users" class="table-row">
              <div class="col user-info">
                <div class="user-name">{{ user.displayName || 'No name' }}</div>
                <div class="user-email">{{ user.email }}</div>
              </div>
              <div class="col">
                <span class="role-badge" [class]="user.role">{{ user.role }}</span>
              </div>
              <div class="col">
                <span class="status-badge" [class.active]="user.isActive" [class.inactive]="!user.isActive">
                  {{ user.isActive ? 'Active' : 'Inactive' }}
                </span>
              </div>
              <div class="col">{{ formatDate(user.createdAt) }}</div>
              <div class="col actions">
                <button 
                  (click)="toggleUserStatus(user)"
                  [class]="user.isActive ? 'btn-danger' : 'btn-success'"
                  class="btn btn-sm">
                  {{ user.isActive ? 'Deactivate' : 'Activate' }}
                </button>
                <button 
                  (click)="toggleUserRole(user)"
                  class="btn btn-sm btn-outline"
                  [disabled]="user._id === currentUserId">
                  {{ user.role === 'admin' ? 'Remove Admin' : 'Make Admin' }}
                </button>
              </div>
            </div>
          </div>

          <div *ngIf="users.length === 0 && !loadingUsers" class="no-data">
            No users found
          </div>

          <div *ngIf="loadingUsers" class="loading">Loading users...</div>
        </div>

        <!-- Reviews Management -->
        <div *ngIf="activeTab === 'reviews'" class="tab-content">
          <div class="section-header">
            <h2>Review Moderation</h2>
            <div class="filters">
              <select [(ngModel)]="reviewStatusFilter" (change)="filterReviews()" class="filter-select">
                <option value="all">All Reviews</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div class="reviews-list" *ngIf="adminReviews.length > 0">
            <div *ngFor="let review of adminReviews" class="review-card admin">
              <div class="review-header">
                <div class="review-info">
                  <h4>{{ review.title }}</h4>
                  <div class="review-meta">
                    <span class="author">By: {{ review.author?.displayName || review.authorName }}</span>
                    <span class="rating">
                      <span *ngFor="let star of [1,2,3,4,5]" 
                            class="star" 
                            [class.active]="star <= review.rating">★</span>
                    </span>
                    <span class="date">{{ formatDate(review.createdAt) }}</span>
                  </div>
                </div>
                <div class="review-status">
                  <span class="status-badge" [class]="review.status">{{ review.status }}</span>
                </div>
              </div>
              
              <p class="review-content">{{ review.content }}</p>
              
              <div class="review-actions" *ngIf="review.status === 'pending'">
                <button 
                  (click)="moderateReview(review._id, 'approved')"
                  class="btn btn-success btn-sm">
                  Approve
                </button>
                <button 
                  (click)="showRejectModal(review)"
                  class="btn btn-danger btn-sm">
                  Reject
                </button>
              </div>
              
              <div *ngIf="review.moderatedBy && review.moderatedAt" class="moderation-info">
                <small>
                  Moderated by {{ review.moderatedBy.displayName }} on {{ formatDate(review.moderatedAt) }}
                  <span *ngIf="review.moderationNote">: {{ review.moderationNote }}</span>
                </small>
              </div>
            </div>
          </div>

          <div *ngIf="adminReviews.length === 0 && !loadingReviews" class="no-data">
            No reviews found
          </div>

          <div *ngIf="loadingReviews" class="loading">Loading reviews...</div>
        </div>

        <!-- System Logs -->
        <div *ngIf="activeTab === 'logs'" class="tab-content">
          <div class="section-header">
            <h2>System Logs</h2>
          </div>

          <div class="logs-list" *ngIf="systemLogs.length > 0">
            <div *ngFor="let log of systemLogs" class="log-entry">
              <div class="log-time">{{ formatDateTime(log.timestamp) }}</div>
              <div class="log-action">{{ log.action }}</div>
              <div class="log-details">{{ log.details }}</div>
            </div>
          </div>

          <div *ngIf="systemLogs.length === 0 && !loadingLogs" class="no-data">
            No logs found
          </div>

          <div *ngIf="loadingLogs" class="loading">Loading logs...</div>
        </div>
      </div>

      <!-- Reject Review Modal -->
      <div *ngIf="showRejectForm" class="modal-overlay">
        <div class="modal">
          <div class="modal-header">
            <h3>Reject Review</h3>
            <button (click)="cancelReject()" class="close-btn">&times;</button>
          </div>
          <div class="modal-body">
            <p>Are you sure you want to reject this review?</p>
            <div class="form-group">
              <label for="rejectNote">Reason (optional):</label>
              <textarea 
                id="rejectNote"
                [(ngModel)]="rejectNote"
                class="form-control"
                rows="3"
                placeholder="Provide a reason for rejection..."></textarea>
            </div>
          </div>
          <div class="modal-actions">
            <button (click)="cancelReject()" class="btn btn-outline">Cancel</button>
            <button (click)="confirmReject()" class="btn btn-danger">Reject Review</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .admin-dashboard {
      min-height: 100vh;
      background: #f8fafc;
    }

    .admin-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 3rem 0;
      text-align: center;
    }

    .admin-header h1 {
      font-size: 2.5rem;
      margin-bottom: 0.5rem;
      font-weight: 700;
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 2rem;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 2rem;
      margin: -2rem 0 3rem 0;
    }

    .stat-card {
      background: white;
      border-radius: 12px;
      padding: 2rem;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
      display: flex;
      align-items: center;
      gap: 1.5rem;
    }

    .stat-icon {
      font-size: 3rem;
      opacity: 0.8;
    }

    .stat-content h3 {
      font-size: 2rem;
      font-weight: 700;
      color: #333;
      margin: 0;
    }

    .stat-content p {
      color: #666;
      margin: 0.25rem 0;
      font-weight: 600;
    }

    .stat-content small {
      color: #999;
      font-size: 0.85rem;
    }

    .admin-tabs {
      display: flex;
      background: white;
      border-radius: 12px;
      padding: 0.5rem;
      margin-bottom: 2rem;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
    }

    .tab-btn {
      flex: 1;
      padding: 1rem 2rem;
      border: none;
      background: transparent;
      border-radius: 8px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      position: relative;
    }

    .tab-btn.active {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
    }

    .badge {
      position: absolute;
      top: 0.5rem;
      right: 0.5rem;
      background: #ef4444;
      color: white;
      border-radius: 50%;
      width: 1.5rem;
      height: 1.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
    }

    .tab-content {
      background: white;
      border-radius: 12px;
      padding: 2rem;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
      flex-wrap: wrap;
      gap: 1rem;
    }

    .section-header h2 {
      margin: 0;
      color: #333;
    }

    .filters {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .search-input, .filter-select {
      padding: 0.75rem;
      border: 2px solid #e2e8f0;
      border-radius: 8px;
      font-size: 0.9rem;
    }

    .search-input {
      min-width: 200px;
    }

    .users-table {
      border-radius: 8px;
      overflow: hidden;
      border: 1px solid #e2e8f0;
    }

    .table-header, .table-row {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr 1fr 2fr;
      gap: 1rem;
      padding: 1rem;
      align-items: center;
    }

    .table-header {
      background: #f8fafc;
      font-weight: 600;
      color: #333;
    }

    .table-row {
      border-top: 1px solid #e2e8f0;
    }

    .table-row:hover {
      background: #f8fafc;
    }

    .user-info {
      display: flex;
      flex-direction: column;
    }

    .user-name {
      font-weight: 600;
      color: #333;
    }

    .user-email {
      color: #666;
      font-size: 0.9rem;
    }

    .role-badge, .status-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.8rem;
      font-weight: 600;
      text-transform: uppercase;
    }

    .role-badge.admin {
      background: #fef3c7;
      color: #d97706;
    }

    .role-badge.user {
      background: #e0f2fe;
      color: #0369a1;
    }

    .status-badge.active {
      background: #dcfce7;
      color: #16a34a;
    }

    .status-badge.inactive {
      background: #fee2e2;
      color: #dc2626;
    }

    .actions {
      display: flex;
      gap: 0.5rem;
    }

    .btn {
      padding: 0.5rem 1rem;
      border: none;
      border-radius: 6px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      font-size: 0.85rem;
    }

    .btn-sm {
      padding: 0.375rem 0.75rem;
      font-size: 0.8rem;
    }

    .btn-success {
      background: #16a34a;
      color: white;
    }

    .btn-danger {
      background: #dc2626;
      color: white;
    }

    .btn-outline {
      background: transparent;
      color: #667eea;
      border: 1px solid #667eea;
    }

    .btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    }

    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      transform: none;
    }

    .reviews-list {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    .review-card.admin {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 1.5rem;
    }

    .review-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1rem;
    }

    .review-info h4 {
      margin: 0 0 0.5rem 0;
      color: #333;
    }

    .review-meta {
      display: flex;
      gap: 1rem;
      font-size: 0.9rem;
      color: #666;
      flex-wrap: wrap;
    }

    .star {
      color: #ddd;
      font-size: 1rem;
    }

    .star.active {
      color: #ffd700;
    }

    .status-badge.pending {
      background: #fef3c7;
      color: #d97706;
    }

    .status-badge.approved {
      background: #dcfce7;
      color: #16a34a;
    }

    .status-badge.rejected {
      background: #fee2e2;
      color: #dc2626;
    }

    .review-content {
      color: #666;
      line-height: 1.6;
      margin-bottom: 1rem;
    }

    .review-actions {
      display: flex;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .moderation-info {
      padding-top: 1rem;
      border-top: 1px solid #e2e8f0;
      color: #666;
    }

    .logs-list {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .log-entry {
      display: grid;
      grid-template-columns: 200px 150px 1fr;
      gap: 1rem;
      padding: 1rem;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      align-items: center;
    }

    .log-time {
      font-family: monospace;
      font-size: 0.9rem;
      color: #666;
    }

    .log-action {
      font-weight: 600;
      color: #333;
    }

    .log-details {
      color: #666;
    }

    .modal-overlay {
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

    .modal {
      background: white;
      border-radius: 12px;
      padding: 2rem;
      width: 90%;
      max-width: 500px;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
    }

    .close-btn {
      background: none;
      border: none;
      font-size: 2rem;
      cursor: pointer;
      color: #666;
    }

    .modal-body {
      margin-bottom: 2rem;
    }

    .form-group {
      margin-bottom: 1rem;
    }

    .form-group label {
      display: block;
      margin-bottom: 0.5rem;
      font-weight: 600;
    }

    .form-control {
      width: 100%;
      padding: 0.75rem;
      border: 2px solid #e2e8f0;
      border-radius: 8px;
      font-size: 1rem;
    }

    .modal-actions {
      display: flex;
      gap: 1rem;
      justify-content: flex-end;
    }

    .loading, .no-data {
      text-align: center;
      padding: 3rem;
      color: #666;
    }

    @media (max-width: 768px) {
      .stats-grid {
        grid-template-columns: 1fr;
      }

      .admin-tabs {
        flex-direction: column;
      }

      .section-header {
        flex-direction: column;
        align-items: stretch;
      }

      .table-header, .table-row {
        grid-template-columns: 1fr;
        gap: 0.5rem;
      }

      .log-entry {
        grid-template-columns: 1fr;
      }

      .review-header {
        flex-direction: column;
        gap: 1rem;
      }

      .review-meta {
        flex-direction: column;
        gap: 0.5rem;
      }
    }
  `]
})
export class AdminDashboardPage implements OnInit {
  stats: DashboardStats | null = null;
  activeTab = 'users';
  
  // Users
  users: User[] = [];
  loadingUsers = false;
  userSearch = '';
  userRoleFilter = 'all';
  userStatusFilter = 'all';
  
  // Reviews
  adminReviews: Review[] = [];
  loadingReviews = false;
  reviewStatusFilter = 'pending';
  showRejectForm = false;
  selectedReview: Review | null = null;
  rejectNote = '';
  
  // Logs
  systemLogs: any[] = [];
  loadingLogs = false;
  
  currentUserId: string;
  
  tabs = [
    { id: 'users', label: 'Users', badge: null as string | null },
    { id: 'reviews', label: 'Reviews', badge: null as string | null },
    { id: 'logs', label: 'System Logs', badge: null as string | null }
  ];

  constructor(
    private adminService: AdminService,
    private reviewsService: ReviewsService,
    private authService: AuthService,
    private router: Router
  ) {
    const user = this.authService.getCurrentUser();
    this.currentUserId = user?.sub || '';
  }

  ngOnInit() {
    if (!this.authService.isAdmin()) {
      this.router.navigate(['/']);
      return;
    }
    
    this.loadDashboardStats();
    this.loadUsers();
    this.loadAdminReviews();
  }

  loadDashboardStats() {
    this.adminService.getDashboardStats().subscribe({
      next: (stats) => {
        this.stats = stats;
        this.tabs[1].badge = stats.reviews.pendingReviews > 0 ? stats.reviews.pendingReviews.toString() : null;
      },
      error: (error) => {
        console.error('Error loading dashboard stats:', error);
      }
    });
  }

  switchTab(tabId: string) {
    this.activeTab = tabId;
    
    // Load data for the selected tab if not already loaded
    switch (tabId) {
      case 'users':
        if (this.users.length === 0) {
          this.loadUsers();
        }
        break;
      case 'reviews':
        if (this.adminReviews.length === 0) {
          this.loadAdminReviews();
        }
        break;
      case 'logs':
        if (this.systemLogs.length === 0) {
          this.loadSystemLogs();
        }
        break;
    }
  }

  loadUsers() {
    this.loadingUsers = true;
    this.adminService.getUsers(1, 50, this.userSearch, this.userRoleFilter, this.userStatusFilter)
      .subscribe({
        next: (response) => {
          this.users = response.users;
          this.loadingUsers = false;
        },
        error: (error) => {
          console.error('Error loading users:', error);
          this.loadingUsers = false;
        }
      });
  }

  searchUsers() {
    this.loadUsers();
  }

  filterUsers() {
    this.loadUsers();
  }

  toggleUserStatus(user: User) {
    if (user._id === this.currentUserId && user.isActive) {
      alert('You cannot deactivate your own account');
      return;
    }

    const newStatus = !user.isActive;
    this.adminService.updateUserStatus(user._id, newStatus).subscribe({
      next: () => {
        user.isActive = newStatus;
        alert(`User ${newStatus ? 'activated' : 'deactivated'} successfully`);
      },
      error: (error) => {
        console.error('Error updating user status:', error);
        alert('Failed to update user status');
      }
    });
  }

  toggleUserRole(user: User) {
    if (user._id === this.currentUserId && user.role === 'admin') {
      alert('You cannot remove your own admin role');
      return;
    }

    const newRole = user.role === 'admin' ? 'user' : 'admin';
    this.adminService.updateUserRole(user._id, newRole).subscribe({
      next: () => {
        user.role = newRole;
        alert(`User role updated to ${newRole} successfully`);
      },
      error: (error) => {
        console.error('Error updating user role:', error);
        alert('Failed to update user role');
      }
    });
  }

  loadAdminReviews() {
    this.loadingReviews = true;
    this.reviewsService.getAdminReviews(1, 50, this.reviewStatusFilter).subscribe({
      next: (response) => {
        this.adminReviews = response.reviews;
        this.loadingReviews = false;
      },
      error: (error) => {
        console.error('Error loading admin reviews:', error);
        this.loadingReviews = false;
      }
    });
  }

  filterReviews() {
    this.loadAdminReviews();
  }

  moderateReview(reviewId: string, status: 'approved' | 'rejected', note = '') {
    this.reviewsService.moderateReview(reviewId, status, note).subscribe({
      next: () => {
        alert(`Review ${status} successfully`);
        this.loadAdminReviews();
        this.loadDashboardStats();
      },
      error: (error) => {
        console.error('Error moderating review:', error);
        alert('Failed to moderate review');
      }
    });
  }

  showRejectModal(review: Review) {
    this.selectedReview = review;
    this.showRejectForm = true;
    this.rejectNote = '';
  }

  confirmReject() {
    if (this.selectedReview) {
      this.moderateReview(this.selectedReview._id, 'rejected', this.rejectNote);
      this.cancelReject();
    }
  }

  cancelReject() {
    this.showRejectForm = false;
    this.selectedReview = null;
    this.rejectNote = '';
  }

  loadSystemLogs() {
    this.loadingLogs = true;
    this.adminService.getSystemLogs().subscribe({
      next: (response) => {
        this.systemLogs = response.logs;
        this.loadingLogs = false;
      },
      error: (error) => {
        console.error('Error loading system logs:', error);
        this.loadingLogs = false;
      }
    });
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString();
  }

  formatDateTime(dateString: string): string {
    return new Date(dateString).toLocaleString();
  }
}
