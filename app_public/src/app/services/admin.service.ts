import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DashboardStats {
  users: {
    totalUsers: number;
    activeUsers: number;
    adminUsers: number;
  };
  debates: {
    totalDebates: number;
    activeDebates: number;
    closedDebates: number;
  };
  reviews: {
    totalReviews: number;
    pendingReviews: number;
    approvedReviews: number;
    averageRating: number;
  };
  recentActivity: {
    newUsers: number;
    newDebates: number;
    newReviews: number;
  };
}

export interface User {
  _id: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UsersResponse {
  users: User[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalUsers: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface UserDetails {
  user: User;
  activity: {
    debates: any[];
    reviews: any[];
    totalDebates: number;
    totalReviews: number;
  };
}

export interface SystemLog {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  user: string;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private apiUrl = 'http://localhost:3001/api/admin';

  constructor(private http: HttpClient) {}

  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.apiUrl}/dashboard`);
  }

  getUsers(
    page = 1, 
    limit = 20, 
    search = '', 
    role = 'all', 
    status = 'all'
  ): Observable<UsersResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString())
      .set('role', role)
      .set('status', status);
    
    if (search) {
      params = params.set('search', search);
    }

    return this.http.get<UsersResponse>(`${this.apiUrl}/users`, { params });
  }

  getUserDetails(id: string): Observable<UserDetails> {
    return this.http.get<UserDetails>(`${this.apiUrl}/users/${id}`);
  }

  updateUserStatus(id: string, isActive: boolean): Observable<any> {
    return this.http.patch(`${this.apiUrl}/users/${id}/status`, { isActive });
  }

  updateUserRole(id: string, role: 'user' | 'admin'): Observable<any> {
    return this.http.patch(`${this.apiUrl}/users/${id}/role`, { role });
  }

  getSystemLogs(page = 1, limit = 50): Observable<any> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    return this.http.get(`${this.apiUrl}/logs`, { params });
  }
}
