import { Component, HostListener, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { DataService, User } from '../core/data.service';
import { IconComponent } from '../ui/icon.component';
import { Option, SelectComponent } from '../ui/select.component';

const PER_PAGE = 6;

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [FormsModule, IconComponent, SelectComponent],
  template: `
    <div class="page stagger">
      <header class="page-head">
        <div><h1>Users</h1><p class="muted">{{ filtered().length }} {{ filtered().length === 1 ? 'person' : 'people' }} match your filters.</p></div>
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
              @for (u of paged(); track u.id; let i = $index) {
                <tr class="row-in" [style.--i]="i">
                  <td>
                    <div class="user-cell">
                      <span class="avatar">{{ initials(u.name) }}</span>
                      <div><div class="strong">{{ u.name }}</div><div class="muted small">{{ u.email }}</div></div>
                    </div>
                  </td>
                  <td><span class="badge" [class]="u.role === 'admin' ? 'badge' : 'badge badge-outline'">{{ u.role === 'admin' ? 'Admin' : 'Customer' }}</span></td>
                  <td><span class="status" [class.on]="u.status === 'active'">{{ u.status === 'active' ? 'Active' : 'Inactive' }}</span></td>
                  <td class="muted">{{ u.joined }}</td>
                  <td class="num">{{ u.orders }}</td>
                  <td class="w-actions">
                    <div class="menu-wrap">
                      <button class="btn btn-ghost btn-icon btn-sm" (click)="toggleMenu(u.id, $event)" aria-label="Row actions"><app-icon name="more" /></button>
                      @if (menu() === u.id) {
                        <div class="menu" (click)="$event.stopPropagation()">
                          <button class="menu-item"><app-icon name="pencil" /> Edit</button>
                          <button class="menu-item" (click)="toggle(u)"><app-icon name="check" /> {{ u.status === 'active' ? 'Deactivate' : 'Activate' }}</button>
                          <div class="menu-sep"></div>
                          <button class="menu-item danger" (click)="remove(u)"><app-icon name="trash" /> Delete</button>
                        </div>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="empty-row">No users match. Try a different search or filter.</td></tr>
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
      <div class="overlay" (click)="showAdd.set(false)">
        <form class="dialog" (click)="$event.stopPropagation()" (ngSubmit)="save()" novalidate>
          <div class="dialog-head">
            <h2>Add user</h2>
            <p class="muted">They'll receive an email to set their password.</p>
          </div>
          <div class="field">
            <label class="label" for="n">Full name</label>
            <input id="n" class="input" name="name" [(ngModel)]="form.name" placeholder="Nurul Izzah" [attr.aria-invalid]="tried() && !form.name.trim()">
            @if (tried() && !form.name.trim()) { <p class="field-error">Enter a name.</p> }
          </div>
          <div class="field">
            <label class="label" for="e">Email</label>
            <input id="e" class="input" type="email" name="email" [(ngModel)]="form.email" placeholder="name@example.com" [attr.aria-invalid]="tried() && !emailOk()">
            @if (tried() && !emailOk()) { <p class="field-error">Enter a valid email.</p> }
          </div>
          <div class="field">
            <span class="label">Role</span>
            <ui-select name="role" [options]="addRoleOpts" [(ngModel)]="form.role" />
          </div>
          <div class="dialog-foot">
            <button type="button" class="btn btn-outline" (click)="showAdd.set(false)">Cancel</button>
            <button type="submit" class="btn">Add user</button>
          </div>
        </form>
      </div>
    }

    @if (toast()) { <div class="toast"><app-icon name="check" /> {{ toast() }}</div> }
  `,
})
export class UsersComponent {
  roleOpts: Option[] = [{ value: 'all', label: 'All roles' }, { value: 'admin', label: 'Admin' }, { value: 'customer', label: 'Customer' }];
  statusOpts: Option[] = [{ value: 'all', label: 'All statuses' }, { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }];
  addRoleOpts: Option[] = this.roleOpts.slice(1);

  q = signal(''); role = signal('all'); status = signal('all'); page = signal(1);
  menu = signal<number | null>(null);
  showAdd = signal(false); tried = signal(false); toast = signal('');
  form = { name: '', email: '', role: 'customer' as 'admin' | 'customer' };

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

  constructor(private data: DataService, route: ActivatedRoute) {
    route.queryParamMap.subscribe(p => {
      this.q.set(p.get('q') ?? ''); this.page.set(1);
      if (p.get('add')) this.openAdd();
    });
  }

  initials(n: string) { return n.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(); }
  emailOk() { return /^\S+@\S+\.\S+$/.test(this.form.email); }
  toggleMenu(id: number, e: Event) { e.stopPropagation(); this.menu.set(this.menu() === id ? null : id); }
  toggle(u: User) { this.data.toggleUser(u.id); this.menu.set(null); this.say(`${u.name} is now ${u.status === 'active' ? 'inactive' : 'active'}`); }
  remove(u: User) { this.data.removeUser(u.id); this.menu.set(null); this.say(`${u.name} was deleted`); }
  openAdd() { this.form = { name: '', email: '', role: 'customer' }; this.tried.set(false); this.showAdd.set(true); }
  save() {
    this.tried.set(true);
    if (!this.form.name.trim() || !this.emailOk()) return;
    this.data.addUser({ name: this.form.name.trim(), email: this.form.email, role: this.form.role });
    this.showAdd.set(false); this.page.set(1);
    this.say(`${this.form.name.trim()} was added`);
  }
  private say(t: string) { this.toast.set(t); setTimeout(() => this.toast.set(''), 2400); }

  @HostListener('document:click') closeMenu() { this.menu.set(null); }
  @HostListener('document:keydown.escape') esc() { this.showAdd.set(false); this.menu.set(null); }
}
