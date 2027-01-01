import {
  HttpClient,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, firstValueFrom, from, switchMap, throwError } from 'rxjs';

export interface User {
  name: string;
  email: string;
}

/**
 * Accounts are kept by Neon Auth, served under /auth on this site so that its session cookie is
 * first-party. The cookie stays out of reach of this code. It buys 15-minute tokens for our API.
 */
@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private token: string | null = null;
  private pending?: Promise<User | null>;
  readonly user = signal<User | null>(null);

  /** Reads the session, and with it a fresh token. Simultaneous callers share one request. */
  load(): Promise<User | null> {
    this.pending ??= this.readSession().finally(() => (this.pending = undefined));
    return this.pending;
  }

  /** A token that is good for at least another 30 seconds, or null when signed out. */
  async freshToken(): Promise<string | null> {
    if (!this.token || expiresAt(this.token) < Date.now() + 30_000) await this.load();
    return this.token;
  }

  async signUp(name: string, email: string, password: string): Promise<void> {
    await firstValueFrom(this.http.post('/auth/sign-up/email', { name, email, password }));
    await this.load();
  }

  async signIn(email: string, password: string): Promise<void> {
    await firstValueFrom(this.http.post('/auth/sign-in/email', { email, password }));
    await this.load();
  }

  async signOut(): Promise<void> {
    await firstValueFrom(this.http.post('/auth/sign-out', {}));
    this.clear();
  }

  clear(): void {
    this.token = null;
    this.user.set(null);
  }

  private async readSession(): Promise<User | null> {
    const response: HttpResponse<{ user: User } | null> = await firstValueFrom(
      this.http.get<{ user: User } | null>('/auth/get-session', { observe: 'response' }),
    );
    this.token = response.headers.get('set-auth-jwt');
    this.user.set((this.token && response.body?.user) || null);
    return this.user();
  }
}

function expiresAt(jwt: string): number {
  const payload = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(payload)).exp * 1000;
}

export const requireUser: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);
  return (auth.user() ?? (await auth.load())) ? true : router.parseUrl('/login');
};

/** Adds the token to calls to our API, and returns to the sign-in page when the session has ended. */
export const withToken: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/')) return next(request);
  const auth = inject(Auth);
  const router = inject(Router);
  return from(auth.freshToken()).pipe(
    switchMap((token) =>
      next(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request),
    ),
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        auth.clear();
        router.navigateByUrl('/login');
      }
      return throwError(() => error);
    }),
  );
};
