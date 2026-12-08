import { Component, HostListener, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService, User } from '../core/data.service';
import { IconComponent } from '../ui/icon.component';
import { Option, SelectComponent } from '../ui/select.component';

const PER_PAGE = 10;

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [FormsModule, IconComponent, SelectComponent],
  template: `
    <div class="page users-page">
      <header class="page-head">
        <div><h1>Users</h1><p class="muted">{{ data.usersLoading() ? 'Loading database directory…' : data.usersError() ? 'Employee and customer data is unavailable.' : filtered().length + ' ' + (filtered().length === 1 ? 'person' : 'people') + ' match your filters.' }}</p></div>
        <button class="btn" (click)="openAdd()"><app-icon name="user-plus" /> Add user</button>
      </header>

      <div class="toolbar">
        <div class="input-wrap grow">
          <span class="input-icon"><app-icon name="search" /></span>
          <input class="input has-icon" type="search" placeholder="Search by name or email" [ngModel]="q()" (ngModelChange)="q.set($event); page.set(1)">
        </div>
        <div class="w-select"><ui-select [options]="roleOpts" [ngModel]="role()" (ngModelChange)="role.set($event); page.set(1)" /></div>
        <div class="w-select"><ui-select [options]="statusOpts" [ngModel]="status()" (ngModelChange)="status.set($event); page.set(1)" /></div>
      </div>

      <section class="card">
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th class="num">Orders</th><th class="w-actions"></th></tr></thead>
            <tbody>
              @if (data.usersLoading()) {
                <tr><td colspan="6"><div class="directory-state" aria-live="polite"><span class="spinner"></span> Loading employees and customers…</div></td></tr>
              } @else if (data.usersError()) {
                <tr><td colspan="6"><div class="directory-state error-state"><span>Could not load database users.</span><button type="button" class="link-orange" (click)="data.refreshUsers()">Retry</button></div></td></tr>
              } @else {
              @for (u of paged(); track u.id; let i = $index) {
                <tr class="row-in" [style.--i]="i">
                  <td>
                    <div class="user-cell">
                      <span class="avatar">{{ initials(u.name) }}</span>
                      <div><div class="strong">{{ u.name }}</div><div class="muted small">{{ u.email }}</div></div>
                    </div>
                  </td>
                  <td><span class="badge" [class]="u.role === 'customer' ? 'badge badge-outline' : 'badge'">{{ roleLabel(u.role) }}</span></td>
                  <td><span class="status" [class.on]="u.status === 'active'">{{ u.status === 'active' ? 'Active' : 'Inactive' }}</span></td>
                  <td class="muted">{{ u.joined }}</td>
                  <td class="num">{{ u.orders }}</td>
                  <td class="w-actions">
                    <div class="menu-wrap">
                      <button class="btn btn-ghost btn-icon btn-sm" (click)="toggleMenu(u.id, $event)" aria-label="Row actions"><app-icon name="more" /></button>
                      @if (menu() === u.id) {
                        <div class="menu" (click)="$event.stopPropagation()">
                          <span class="menu-item muted"><app-icon name="lock" /> Database record</span>
                        </div>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="empty-row">No users match. Try a different search or filter.</td></tr>
              }
              }
            </tbody>
          </table>
        </div>
        <div class="card-footer row-between">
          <span class="muted small">Showing {{ from() }}–{{ to() }} of {{ filtered().length }}</span>
          <div class="row-gap">
            <button class="btn btn-outline btn-sm" [disabled]="page() === 1" (click)="page.set(page() - 1)"><app-icon name="chevron-left" /> Previous</button>
            <button class="btn btn-outline btn-sm" [disabled]="page() >= pages()" (click)="page.set(page() + 1)">Next <app-icon name="chevron-right" /></button>
          </div>
        </div>
      </section>
    </div>

    @if (showAdd()) {
      <div class="overlay" (click)="closeAdd()">
        <form class="dialog" role="dialog" aria-modal="true" aria-labelledby="add-user-title" aria-describedby="add-user-description"
          tabindex="-1" (click)="$event.stopPropagation()" (ngSubmit)="save()" novalidate>
          <header class="dialog-head">
            <span class="dialog-mark"><app-icon name="user-plus" [size]="20" /></span>
            <div class="dialog-copy">
              <span class="eyebrow">NEW ACCOUNT</span>
              <h2 id="add-user-title">{{ form.role === 'customer' ? 'Add customer' : 'Add employee' }}</h2>
              <p id="add-user-description" class="muted">Account creation is not connected to the database yet. Existing records below are read directly from MySQL.</p>
            </div>
            <button type="button" class="dialog-close" aria-label="Close dialog" (click)="closeAdd()"><app-icon name="x" [size]="18" /></button>
          </header>
          <div class="field">
            <label class="label" for="n">Full name</label>
            <input id="n" class="input" name="name" [(ngModel)]="form.name" placeholder="Nurul Izzah" autocomplete="name" maxlength="120" autofocus
              [attr.aria-invalid]="tried() && !form.name.trim()" [attr.aria-describedby]="tried() && !form.name.trim() ? 'name-error' : null">
            @if (tried() && !form.name.trim()) { <p id="name-error" class="field-error">Enter a name.</p> }
          </div>
          <div class="field">
            <label class="label" for="e">Email</label>
            <input id="e" class="input" type="email" name="email" [(ngModel)]="form.email" placeholder="name@example.com" autocomplete="email" maxlength="254"
              [attr.aria-invalid]="tried() && (!emailOk() || !emailAvailable())"
              [attr.aria-describedby]="tried() && (!emailOk() || !emailAvailable()) ? 'email-error' : null">
            @if (tried() && !emailOk()) { <p id="email-error" class="field-error">Enter a valid email address.</p> }
            @else if (tried() && !emailAvailable()) { <p id="email-error" class="field-error">An account with this email already exists.</p> }
          </div>
          <div class="field" role="group" aria-labelledby="role-label">
            <span class="label" id="role-label">Account type</span>
            <ui-select name="role" [options]="addRoleOpts" [(ngModel)]="form.role" />
          </div>
          <div class="dialog-foot">
            <button type="button" class="btn btn-outline" (click)="closeAdd()">Cancel</button>
            <button type="submit" class="btn" disabled title="Database account creation is not implemented yet"><app-icon name="user-plus" [size]="16" /> Not available yet</button>
          </div>
        </form>
      </div>
    }

    @if (toast()) { <div class="toast" role="status" aria-live="polite"><app-icon name="check" /> {{ toast() }}</div> }
  `,
  styles: [`
    :host .users-page {
      animation-duration: 220ms;
    }

    :host .users-page .row-in {
      animation-duration: 180ms;
      animation-delay: calc(var(--i, 0) * 18ms);
    }

    :host .dialog {
      width: min(100%, 500px);
      gap: 1.15rem;
      padding: clamp(1.25rem, 4vw, 1.75rem);
      max-height: min(90dvh, 720px);
      overflow-y: auto;
    }

    :host .dialog-head {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: start;
      gap: .85rem;
    }

    :host .dialog-mark {
      display: grid;
      place-items: center;
      width: 2.75rem;
      height: 2.75rem;
      border-radius: 14px;
      color: var(--primary);
      background: color-mix(in oklab, var(--primary) 12%, transparent);
    }

    :host .dialog-copy { display: grid; gap: .3rem; }
    :host .dialog-copy h2 { font-size: 1.3rem; }
    :host .dialog-copy p { font-size: .875rem; line-height: 1.45; }
    :host .dialog-close { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; border: 0; border-radius: 10px; color: var(--muted-foreground); background: transparent; cursor: pointer; }
    :host .dialog-close:hover { color: var(--foreground); background: var(--accent); }
    :host .dialog-close:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
    :host .dialog-foot { padding-top: .85rem; border-top: 1px solid var(--border); }
    :host .dialog-foot .btn { min-height: 2.65rem; }
    :host .directory-state { display: flex; align-items: center; justify-content: center; gap: .65rem; min-height: 8rem; color: var(--muted-foreground); }
    :host .directory-state .spinner { width: 1rem; height: 1rem; border-color: var(--primary); border-right-color: transparent; }
    :host .error-state { flex-direction: column; color: var(--destructive); }

    @media (max-width: 520px) {
      :host .overlay { place-items: end center; padding: .65rem; }
      :host .dialog { border-radius: 20px; padding: 1.2rem; }
      :host .dialog-foot { display: grid; grid-template-columns: 1fr 1fr; }
    }
  `],
})
export class UsersComponent {
  roleOpts: Option[] = [{ value: 'all', label: 'All roles' }, { value: 'admin', label: 'Admin' }, { value: 'staff', label: 'Staff' }, { value: 'customer', label: 'Customer' }];
  statusOpts: Option[] = [{ value: 'all', label: 'All statuses' }, { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }];
  addRoleOpts: Option[] = [{ value: 'admin', label: 'Employee (Admin)' }, { value: 'staff', label: 'Employee (Staff)' }, { value: 'customer', label: 'Customer' }];

  q = signal(''); role = signal('all'); status = signal('all'); page = signal(1);
  menu = signal<string | null>(null);
  showAdd = signal(false); tried = signal(false); toast = signal('');
  form = { name: '', email: '', role: 'customer' as 'admin' | 'staff' | 'customer' };

  filtered = computed(() => {
    const q = this.q().toLowerCase().trim();
    return this.data.users().filter(u =>
      (this.role() === 'all' || u.role === this.role()) &&
      (this.status() === 'all' || u.status === this.status()) &&
      (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)));
  });
  pages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PER_PAGE)));
  paged = computed(() => this.filtered().slice((Math.min(this.page(), this.pages()) - 1) * PER_PAGE, Math.min(this.page(), this.pages()) * PER_PAGE));
  from = computed(() => this.filtered().length ? (Math.min(this.page(), this.pages()) - 1) * PER_PAGE + 1 : 0);
  to = computed(() => this.from() + this.paged().length - (this.paged().length ? 1 : 0));

  constructor(public data: DataService, private route: ActivatedRoute, private router: Router) {
    route.queryParamMap.subscribe(p => {
      this.q.set(p.get('q') ?? ''); this.page.set(1);
      if (p.get('add')) this.openAdd();
    });
  }

  initials(n: string) { return n.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(); }
  roleLabel(role: User['role']) { return role === 'customer' ? 'Customer' : role === 'staff' ? 'Employee' : 'Admin'; }
  emailOk() { return /^\S+@\S+\.\S+$/.test(this.form.email); }
  emailAvailable() { return !this.data.users().some(user => user.email.toLowerCase() === this.form.email.trim().toLowerCase()); }
  toggleMenu(id: string, e: Event) { e.stopPropagation(); this.menu.set(this.menu() === id ? null : id); }
  openAdd() { this.form = { name: '', email: '', role: 'customer' }; this.tried.set(false); this.showAdd.set(true); }
  closeAdd() {
    this.showAdd.set(false);
    this.tried.set(false);
    if (this.route.snapshot.queryParamMap.has('add')) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { add: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    }
  }
  save() {
    this.tried.set(true);
    if (!this.form.name.trim() || !this.emailOk() || !this.emailAvailable()) return;
    this.say('Database account creation is not available yet. No record was saved.');
  }
  private say(t: string) { this.toast.set(t); setTimeout(() => this.toast.set(''), 2400); }

  @HostListener('document:click') closeMenu() { this.menu.set(null); }
  @HostListener('document:keydown.escape') esc() { this.closeAdd(); this.menu.set(null); }
}
