import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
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
    <main><router-outlet /></main>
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

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl('/login');
  }
}
