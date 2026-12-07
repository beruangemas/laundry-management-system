import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { DataService } from '../core/data.service';
import { ThemeService } from '../core/theme.service';
import { IconComponent } from '../ui/icon.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  template: `
    <div class="shell">
      <header class="topbar">
        <nav class="pill-nav" aria-label="Main">
          @for (n of nav(); track n.path) {
            <a [routerLink]="n.path" routerLinkActive="active">
              <app-icon [name]="n.icon" [size]="16" /> {{ n.label }}
              @if (n.count) { <span class="count">{{ n.count }}</span> }
            </a>
          }
        </nav>
        <div class="top-right">
          <span class="live">{{ live() }}</span>
          <a class="btn btn-cta" [routerLink]="cta().path" [queryParams]="cta().q"><app-icon [name]="cta().icon" [size]="18" /> {{ cta().label }}</a>
        </div>
      </header>

      <section class="stage">
        <div class="stage-head">
          <button class="icon-circle theme-toggle" [class.is-dark]="theme.dark()" (click)="theme.toggle($event)" aria-label="Toggle theme"><app-icon [name]="theme.dark() ? 'sun' : 'moon'" /></button>
          <div class="brand">
            <span class="brand-circle"><app-icon name="droplet" [size]="18" /></span>
            <span class="brand-text"><small>Laundry</small><b>Management</b></span>
          </div>
          <span class="head-sep"></span>
          <div class="menu-wrap">
            <button class="user-chip" (click)="toggleMenu($event)" aria-haspopup="menu">
              <span class="avatar">{{ initials() }}</span>
              <span class="brand-text"><b>{{ auth.user()?.name }}</b><small>{{ admin() ? 'Administrator' : 'Customer' }}</small></span>
            </button>
            @if (menuOpen()) {
              <div class="menu" (click)="$event.stopPropagation()">
                <button class="menu-item theme-toggle" [class.is-dark]="theme.dark()" (click)="theme.toggle($event)"><app-icon [name]="theme.dark() ? 'sun' : 'moon'" /> {{ theme.dark() ? 'Light mode' : 'Dark mode' }}</button>
                <div class="menu-sep"></div>
                <button class="menu-item danger" (click)="signOut()"><app-icon name="logout" /> Sign out</button>
              </div>
            }
          </div>
          @if (admin()) {
            <div class="head-search">
              <app-icon name="search" [size]="16" />
              <input class="input" type="search" placeholder="Search users…" aria-label="Search users" (keydown.enter)="search($any($event.target).value)">
            </div>
          }
        </div>
        <router-outlet />
      </section>
    </div>
  `,
})
export class ShellComponent {
  auth = inject(AuthService); theme = inject(ThemeService); data = inject(DataService); router = inject(Router);
  menuOpen = signal(false);
  admin = computed(() => this.auth.user()?.role === 'admin');
  nav = computed(() => this.admin()
    ? [{ path: '/dashboard', label: 'Dashboard', icon: 'dashboard', count: 0 }, { path: '/users', label: 'Users', icon: 'users', count: this.data.users().length }]
    : [{ path: '/dashboard', label: 'Dashboard', icon: 'dashboard', count: 0 }, { path: '/checkout', label: 'New order', icon: 'shirt', count: 0 }]);
  cta = computed(() => this.admin()
    ? { path: '/users', q: { add: 1 }, icon: 'user-plus', label: 'Add user' }
    : { path: '/checkout', q: {}, icon: 'plus', label: 'New order' });
  live = computed(() => {
    if (this.admin()) return `${this.data.openCount()} orders open`;
    const n = this.data.myOrders(this.auth.user()?.email ?? '').filter(o => !['ready', 'collected', 'cancelled'].includes(o.stage)).length;
    return `${n} ${n === 1 ? 'order' : 'orders'} in progress`;
  });
  initials() { return (this.auth.user()?.name ?? '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(); }
  toggleMenu(e: Event) { e.stopPropagation(); this.menuOpen.update(v => !v); }
  search(q: string) { this.router.navigate(['/users'], { queryParams: { q } }); }
  signOut() { this.auth.logout(); this.router.navigateByUrl('/login'); }
  @HostListener('document:click') close() { this.menuOpen.set(false); }
}
