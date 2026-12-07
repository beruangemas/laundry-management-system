import { Injectable, signal } from '@angular/core';

export type Role = 'admin' | 'customer';
export interface SessionUser { name: string; email: string; role: Role; }

// Mock auth for the UI only. Replace with real API calls later.
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<SessionUser | null>(this.load());

  login(email: string, role: Role) {
    const raw = email.split('@')[0].replace(/[._-]+/g, ' ');
    const name = raw.replace(/\b\w/g, c => c.toUpperCase());
    this.set({ name, email, role });
  }
  register(name: string, email: string) { this.set({ name, email, role: 'customer' }); }
  logout() { this.set(null); }

  private set(u: SessionUser | null) {
    this.user.set(u);
    try { u ? localStorage.setItem('lms-user', JSON.stringify(u)) : localStorage.removeItem('lms-user'); } catch {}
  }
  private load(): SessionUser | null {
    try { return JSON.parse(localStorage.getItem('lms-user') ?? 'null'); } catch { return null; }
  }
}
