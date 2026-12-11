import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface AuthSession {
  token: string;
  username: string;
  fullName: string;
  role: string;
}

const STORAGE_KEY = 'lautkita-auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private session: AuthSession | null = this.readSession();

  get currentUser(): AuthSession | null {
    return this.session;
  }

  get isLoggedIn(): boolean {
    return this.session !== null;
  }

  login(username: string, password: string): Observable<AuthSession> {
    return this.http.post<AuthSession>('/api/auth/login', { username, password })
      .pipe(tap(session => this.save(session)));
  }

  logout(): void {
    this.session = null;
    localStorage.removeItem(STORAGE_KEY);
  }

  private save(session: AuthSession): void {
    this.session = session;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }

  private readSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) as AuthSession : null;
    } catch {
      return null;
    }
  }
}
