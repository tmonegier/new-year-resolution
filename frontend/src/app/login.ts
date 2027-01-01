import { HttpClient, httpResource } from '@angular/common/http';
import { Component, inject, input } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-login',
  imports: [MatButton],
  template: `
    <h1>Keep the promises you can count.</h1>
    <p class="muted">
      Set three targets for the year, log your progress, and see if you're on pace.
    </p>
    @if (error() !== undefined) {
      <p class="error" role="alert">Google sign-in didn't complete. Please try again.</p>
    }
    @if (config.hasValue()) {
      @if (config.value().demo) {
        <button matButton="filled" (click)="demoSignIn()">Open the demo</button>
      } @else {
        <a matButton="filled" href="/oauth2/authorization/google">Sign in with Google</a>
      }
    } @else if (config.error()) {
      <p class="error" role="alert">The server isn't responding. Reload the page in a moment.</p>
    } @else {
      <p class="late muted" role="status">Waking up the server. This can take a few seconds.</p>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 24px;
      justify-items: start;
      padding-top: 18vh;
      max-width: 520px;
    }
    h1 {
      font-size: clamp(2.25rem, 7vw, 3.5rem);
      line-height: 1.05;
      letter-spacing: -0.02em;
    }
  `,
})
export class Login {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  /** Present in the URL when Google sends the user back without a sign-in. */
  readonly error = input<string>();
  protected readonly config = httpResource<{ demo: boolean }>(() => '/api/config');

  protected async demoSignIn(): Promise<void> {
    await firstValueFrom(this.http.post('/api/demo-login', null));
    await this.router.navigateByUrl('/');
  }
}
