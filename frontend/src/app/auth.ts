import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, firstValueFrom, throwError } from 'rxjs';

export interface User {
  name: string;
  email: string;
  picture: string | null;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  readonly user = signal<User | null>(null);

  async load(): Promise<User | null> {
    try {
      this.user.set(await firstValueFrom(this.http.get<User>('/api/me')));
    } catch (error) {
      if (!(error instanceof HttpErrorResponse && error.status === 401)) throw error;
      this.user.set(null);
    }
    return this.user();
  }

  async signOut(): Promise<void> {
    await firstValueFrom(this.http.post('/api/logout', null));
    this.user.set(null);
  }
}

export const requireUser: CanActivateFn = async () => {
  const auth = inject(Auth);
  const router = inject(Router);
  return (auth.user() ?? (await auth.load())) ? true : router.parseUrl('/login');
};

/** Sends the user back to the sign-in page when the session has ended. */
export const signInWhenExpired: HttpInterceptorFn = (request, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && auth.user()) {
        auth.user.set(null);
        router.navigateByUrl('/login');
      }
      return throwError(() => error);
    }),
  );
};
