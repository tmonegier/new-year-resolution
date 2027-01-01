import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, NavigationError, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { Auth } from './auth';

@Component({
  selector: 'app-root',
  imports: [MatButton, RouterLink, RouterOutlet],
  template: `
    @if (auth.user(); as user) {
      <header>
        <a class="brand" routerLink="/">Resolutions</a>
        @if (user.picture) {
          <img [src]="user.picture" alt="" referrerpolicy="no-referrer" />
        }
        <span class="name">{{ user.name }}</span>
        <button matButton (click)="signOut()">Sign out</button>
      </header>
    }
    <main>
      <router-outlet />
      @switch (start()) {
        @case ('waiting') {
          <p class="late muted" role="status">Waking up the server. This can take a few seconds.</p>
        }
        @case ('failed') {
          <p class="error" role="alert">
            The server isn't responding.
            <button matButton (click)="reload()">Try again</button>
          </p>
        }
      }
    </main>
  `,
  styles: `
    header,
    main {
      max-width: 960px;
      margin: 0 auto;
      padding: 16px 24px;
    }
    header {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand {
      margin-right: auto;
      font-weight: 700;
      text-decoration: none;
    }
    img {
      width: 32px;
      height: 32px;
      border-radius: 50%;
    }
    @media (max-width: 480px) {
      .name {
        display: none;
      }
    }
  `,
})
export class App {
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);

  /** The first page waits for the server, which may have been stopped while nobody used it. */
  protected readonly start = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd || event instanceof NavigationError),
      map((event): 'waiting' | 'done' | 'failed' =>
        event instanceof NavigationEnd ? 'done' : 'failed',
      ),
    ),
    { initialValue: 'waiting' as const },
  );

  protected reload(): void {
    location.reload();
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/login');
  }
}
