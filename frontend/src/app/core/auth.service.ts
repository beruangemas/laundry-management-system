import { HttpClient } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { apiUrl } from './api-url';

export type Role = 'admin' | 'staff' | 'customer';
export interface SessionUser { name: string; email: string; role: Role; }

const SESSION_KEY = 'lms-user-v2';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<SessionUser | null>(this.load());

  constructor(private http: HttpClient) { }

  login(email: string, password: string): Observable<SessionUser> {
    return this.http.post<SessionUser>(apiUrl('/api/auth/login'), { email: email.trim(), password }).pipe(
      tap(user => this.set(user)),
    );
  }

  register(name: string, contactNumber: string, dateOfBirth: string, email: string, password: string): Observable<SessionUser> {
    return this.http.post<SessionUser>(apiUrl('/api/auth/register'), {
      fullName: name.trim(),
      contactNumber: contactNumber.trim(),
      dateOfBirth,
      email: email.trim().toLowerCase(),
      password,
    }).pipe(tap(user => this.set(user)));
  }

  logout() { this.set(null); }

  private set(user: SessionUser | null) {
    this.user.set(user);
    try {
      user ? localStorage.setItem(SESSION_KEY, JSON.stringify(user)) : localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem('lms-user');
    } catch { }
  }

  private load(): SessionUser | null {
    try {
      // Discard prior UI-only sessions whose role came from the login form.
      localStorage.removeItem('lms-user');
      const saved = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as SessionUser | null;
      if (!saved || typeof saved.email !== 'string' || typeof saved.name !== 'string'
          || !['admin', 'staff', 'customer'].includes(saved.role)) return null;
      return saved;
    } catch { return null; }
  }
}
