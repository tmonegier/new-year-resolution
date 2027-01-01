import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router } from '@angular/router';
import { Auth } from './auth';

@Component({
  selector: 'app-login',
  imports: [MatButton, MatFormFieldModule, MatInput, ReactiveFormsModule],
  template: `
    <h1>Keep the promises you can count.</h1>
    <p class="muted">
      Set three targets for the year, log your progress, and see if you're on pace.
    </p>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <h2>{{ creating() ? 'Create your account' : 'Sign in' }}</h2>
      @if (creating()) {
        <mat-form-field>
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" autocomplete="name" maxlength="100" />
          <mat-error>Enter your name.</mat-error>
        </mat-form-field>
      }
      <mat-form-field>
        <mat-label>Email</mat-label>
        <input matInput type="email" formControlName="email" autocomplete="email" />
        <mat-error>Enter a valid email address.</mat-error>
      </mat-form-field>
      <mat-form-field>
        <mat-label>Password</mat-label>
        <input
          matInput
          type="password"
          formControlName="password"
          [attr.autocomplete]="creating() ? 'new-password' : 'current-password'"
        />
        <mat-error>Use 8 to 128 characters.</mat-error>
      </mat-form-field>
      @if (failure()) {
        <p class="error" role="alert">{{ failure() }}</p>
      }
      <button matButton="filled" type="submit" [disabled]="busy()">
        {{ creating() ? 'Create account' : 'Sign in' }}
      </button>
      <button matButton type="button" (click)="toggle()">
        {{ creating() ? 'I already have an account' : 'Create an account' }}
      </button>
    </form>
  `,
  styles: `
    :host {
      display: grid;
      gap: 24px;
      padding-top: 10vh;
      max-width: 520px;
    }
    h1 {
      font-size: clamp(2.25rem, 7vw, 3.5rem);
      line-height: 1.05;
      letter-spacing: -0.02em;
    }
    h2 {
      margin-bottom: 8px;
      font-size: 1.25rem;
    }
    form {
      display: grid;
      gap: 8px;
      max-width: 360px;
    }
  `,
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly creating = signal(false);
  protected readonly busy = signal(false);
  protected readonly failure = signal('');

  protected readonly form = new FormGroup({
    name: new FormControl(
      { value: '', disabled: true },
      { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] },
    ),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8), Validators.maxLength(128)],
    }),
  });

  protected toggle(): void {
    this.creating.update((creating) => !creating);
    this.failure.set('');
    // A disabled field doesn't count when the form is checked.
    if (this.creating()) this.form.controls.name.enable();
    else this.form.controls.name.disable();
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid || this.busy()) return;
    const { name, email, password } = this.form.getRawValue();
    this.busy.set(true);
    this.failure.set('');
    try {
      if (this.creating()) await this.auth.signUp(name.trim(), email, password);
      else await this.auth.signIn(email, password);
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.failure.set(explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}

function explain(error: unknown): string {
  const code: string = (error instanceof HttpErrorResponse && error.error?.code) || '';
  if (code === 'INVALID_EMAIL_OR_PASSWORD') return 'The email or password is wrong.';
  if (code.startsWith('USER_ALREADY_EXISTS')) {
    return 'This email already has an account. Sign in instead.';
  }
  return "That didn't work. Check your connection and try again.";
}
