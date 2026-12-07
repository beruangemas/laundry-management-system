import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { IconComponent } from '../ui/icon.component';
import { AuthArtComponent } from './auth-art.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink, AuthArtComponent, IconComponent],
  template: `
    <div class="auth">
      <div class="auth-card">
      <app-auth-art />
      <section class="auth-form">
        <button type="button" class="btn btn-outline btn-icon theme-btn theme-toggle" [class.is-dark]="theme.dark()" (click)="theme.toggle($event)" aria-label="Toggle theme">
          <app-icon [name]="theme.dark() ? 'sun' : 'moon'" [size]="16" />
        </button>

        <div class="auth-box stagger">
          <div class="logo-mark"><app-icon name="droplet" [size]="20" /></div>
          <div>
            <h1>Welcome back</h1>
            <p class="muted">Sign in to keep every order moving.</p>
          </div>

          <form (ngSubmit)="submit()" novalidate class="form">
            <div class="field">
              <label class="label" for="email">Email</label>
              <input id="email" class="input" type="email" name="email" [(ngModel)]="email" placeholder="you@example.com"
                autocomplete="email" [attr.aria-invalid]="tried() && !emailOk()">
              @if (tried() && !emailOk()) { <p class="field-error">Enter a valid email address.</p> }
            </div>
            <div class="field">
              <label class="label" for="password">Password</label>
              <div class="input-wrap">
                <input id="password" class="input" [type]="show() ? 'text' : 'password'" name="password" [(ngModel)]="password"
                  placeholder="••••••••" autocomplete="current-password" [attr.aria-invalid]="tried() && password.length < 6">
                <button type="button" class="input-btn" (click)="show.set(!show())" [attr.aria-label]="show() ? 'Hide password' : 'Show password'">
                  <app-icon [name]="show() ? 'eye-off' : 'eye'" [size]="16" />
                </button>
              </div>
              @if (tried() && password.length < 6) { <p class="field-error">Password must be at least 6 characters.</p> }
            </div>
            <label class="check-row"><input class="checkbox" type="checkbox" name="remember" [(ngModel)]="remember"> Remember me</label>
            @if (loginError()) { <p class="field-error" role="alert">{{ loginError() }}</p> }
            <button class="btn btn-lg" type="submit" [disabled]="loading()">
              @if (loading()) { <span class="spinner"></span> Signing in… } @else { Sign in }
            </button>
          </form>

          <p class="muted center">New to Laundry Management System? <a class="link" routerLink="/register">Create an account</a></p>
        </div>
      </section>
      </div>
    </div>
  `,
})
export class LoginComponent {
  email = ''; password = ''; remember = false;
  show = signal(false);
  tried = signal(false);
  loading = signal(false);
  loginError = signal('');
  constructor(private auth: AuthService, private router: Router, public theme: ThemeService) {}

  emailOk() { return /^\S+@\S+\.\S+$/.test(this.email); }
  submit() {
    this.tried.set(true);
    if (!this.emailOk() || this.password.length < 6) return;
    this.loginError.set('');
    this.loading.set(true);
    this.auth.login(this.email, this.password).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: error => {
        this.loading.set(false);
        this.loginError.set(error.status === 401
          ? 'Email or password is incorrect.'
          : 'Could not reach the sign-in service. Start Tomcat and try again.');
      },
    });
  }
}
