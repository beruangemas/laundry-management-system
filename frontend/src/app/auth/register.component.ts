import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { DatePickerComponent } from '../ui/date-picker.component';
import { IconComponent } from '../ui/icon.component';
import { AuthArtComponent } from './auth-art.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink, AuthArtComponent, DatePickerComponent, IconComponent],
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
            <h1>Create your account</h1>
            <p class="muted">Book pickups and track every order.</p>
          </div>

          <form (ngSubmit)="submit()" novalidate class="form">
            <div class="field">
              <label class="label" for="name">Full name</label>
              <input id="name" class="input" name="name" [(ngModel)]="name" placeholder="Aisyah Rahman" autocomplete="name"
                [attr.aria-invalid]="tried() && !name.trim()">
              @if (tried() && !name.trim()) { <p class="field-error">Enter your full name.</p> }
            </div>
            <div class="field">
              <label class="label" for="contactNumber">Phone number</label>
              <input id="contactNumber" class="input" type="tel" name="contactNumber" [(ngModel)]="contactNumber"
                placeholder="e.g. 0123456789" autocomplete="tel" [attr.aria-invalid]="tried() && !contactNumber.trim()">
              @if (tried() && !contactNumber.trim()) { <p class="field-error">Enter your phone number.</p> }
            </div>
            <div class="field">
              <label class="label" for="dob">Date of birth</label>
              <app-date-picker id="dob" name="dob" [(ngModel)]="dateOfBirth" [max]="maxDateOfBirth"
                [invalid]="tried() && !dateOfBirthOk()" placeholder="dd/mm/yyyy" ariaLabel="Choose your date of birth" />
              @if (tried() && !dateOfBirthOk()) { <p class="field-error">Enter a valid date of birth that is not in the future.</p> }
            </div>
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
                  placeholder="At least 8 characters" autocomplete="new-password" [attr.aria-invalid]="tried() && password.length < 8">
                <button type="button" class="input-btn" (click)="show.set(!show())" [attr.aria-label]="show() ? 'Hide password' : 'Show password'">
                  <app-icon [name]="show() ? 'eye-off' : 'eye'" [size]="16" />
                </button>
              </div>
              <div class="strength" aria-hidden="true"><i [style.width.%]="strength() * 25" [attr.data-s]="strength()"></i></div>
              @if (tried() && password.length < 8) { <p class="field-error">Use at least 8 characters.</p> }
            </div>
            <div class="field">
              <label class="label" for="confirm">Confirm password</label>
              <input id="confirm" class="input" [type]="show() ? 'text' : 'password'" name="confirm" [(ngModel)]="confirm"
                autocomplete="new-password" [attr.aria-invalid]="tried() && confirm !== password">
              @if (tried() && confirm !== password) { <p class="field-error">Passwords do not match.</p> }
            </div>
            @if (registerError()) { <p class="field-error" role="alert">{{ registerError() }}</p> }
            <button class="btn btn-lg" type="submit" [disabled]="loading()">
              @if (loading()) { <span class="spinner"></span> Creating account… } @else { Create account }
            </button>
          </form>

          <p class="muted center">Already have an account? <a class="link" routerLink="/">Sign in</a></p>
        </div>
      </section>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  name = ''; contactNumber = ''; dateOfBirth = ''; email = ''; password = ''; confirm = '';
  readonly maxDateOfBirth = this.toIsoDate(new Date());
  show = signal(false);
  tried = signal(false);
  loading = signal(false);
  registerError = signal('');
  constructor(private auth: AuthService, private router: Router, public theme: ThemeService) {}

  private toIsoDate(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  emailOk() { return /^\S+@\S+\.\S+$/.test(this.email); }
  dateOfBirthOk() {
    if (!this.dateOfBirth) return false;
    const date = new Date(`${this.dateOfBirth}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return !Number.isNaN(date.getTime()) && date <= today;
  }
  strength() {
    const p = this.password;
    return [p.length >= 8, /[A-Z]/.test(p) && /[a-z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
  }
  submit() {
    this.tried.set(true);
    if (!this.name.trim() || !this.contactNumber.trim() || !this.dateOfBirthOk()
        || !this.emailOk() || this.password.length < 8 || this.confirm !== this.password) return;
    this.registerError.set('');
    this.loading.set(true);
    this.auth.register(this.name, this.contactNumber, this.dateOfBirth, this.email, this.password).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: error => {
        this.loading.set(false);
        this.registerError.set(error.status === 409
          ? 'This email is already registered. Sign in or use another email.'
          : error.error?.message ?? 'Could not create your account. Please try again.');
      },
    });
  }
}
