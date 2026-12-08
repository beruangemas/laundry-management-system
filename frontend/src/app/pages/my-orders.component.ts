import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { DataService, Order, stageLabel } from '../core/data.service';
import { IconComponent } from '../ui/icon.component';
import { Option, SelectComponent } from '../ui/select.component';

const ORDERS_PER_PAGE = 10;

@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, SelectComponent],
  template: `
    <div class="page my-orders-page">
      <header class="page-head">
        <div>
          <h1>{{ historyView ? 'Order history' : 'My orders' }}</h1>
          <p class="muted">{{ data.ordersLoading() ? 'Loading orders from the database…' : data.ordersError() ? 'Your orders are unavailable.' : resultSummary() }}</p>
        </div>
        <a class="btn" routerLink="/checkout"><app-icon name="plus" /> New order</a>
      </header>

      <div class="toolbar">
        <div class="input-wrap grow">
          <span class="input-icon"><app-icon name="search" /></span>
          <input class="input has-icon" type="search" placeholder="Search order, service, or status" aria-label="Search your orders" [ngModel]="query()" (ngModelChange)="query.set($event); page.set(1)">
        </div>
        <div class="w-select"><ui-select [options]="statusOpts" [ngModel]="status()" (ngModelChange)="status.set($event); page.set(1)" /></div>
      </div>

      <section class="card" aria-label="Your order records">
        <div class="table-wrap">
          <table class="table orders-table">
            <thead><tr><th>Order</th><th>Qty</th><th>Due date</th><th>Status</th><th>Payment</th><th class="num">Total</th><th class="w-actions"></th></tr></thead>
            <tbody>
              @if (loading()) {
                <tr><td colspan="7"><div class="directory-state" role="status" aria-live="polite"><span class="spinner"></span> Loading your orders…</div></td></tr>
              } @else if (failed()) {
                <tr><td colspan="7"><div class="directory-state error-state"><span>Could not load your orders.</span>@if (data.ordersError()) { <button type="button" class="link-orange" (click)="data.refreshOrders()">Retry orders</button> } @if (data.usersError()) { <button type="button" class="link-orange" (click)="data.refreshUsers()">Retry account</button> }</div></td></tr>
              } @else {
                @for (order of paged(); track order.id; let i = $index) {
                  <tr class="row-in" [style.--i]="i">
                    <td>
                      <a class="user-cell order-link" [routerLink]="['/orders', order.id]">
                        <span class="avatar"><app-icon name="shirt" [size]="16" /></span>
                        <div><div class="strong">{{ order.id }}</div><div class="muted small">{{ order.service }}</div></div>
                      </a>
                    </td>
                    <td>{{ quantity(order) }}</td>
                    <td class="muted">{{ order.due || 'Not scheduled' }}</td>
                    <td><span class="order-stage" [attr.data-stage]="order.stage">{{ label(order.stage) }}</span></td>
                    <td>{{ paymentLabel(order.paymentMethod) }}</td>
                    <td class="num strong">RM {{ order.total.toFixed(2) }}</td>
                    <td class="w-actions">
                      <div class="menu-wrap">
                        <button class="btn btn-ghost btn-icon btn-sm" (click)="toggleMenu(order.id, $event)" aria-label="Row actions"><app-icon name="more" /></button>
                        @if (menu() === order.id) {
                          <div class="menu" (click)="$event.stopPropagation()">
                            <a class="menu-item" [routerLink]="['/orders', order.id]"><app-icon name="chevron-right" /> View order</a>
                          </div>
                        }
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr><td colspan="7" class="empty-row">{{ emptyMessage() }}</td></tr>
                }
              }
            </tbody>
          </table>
        </div>
        <div class="card-footer row-between">
          <span class="muted small">Showing {{ from() }}–{{ to() }} of {{ filtered().length }}</span>
          <div class="row-gap">
            <button class="btn btn-outline btn-sm" [disabled]="currentPage() === 1" (click)="page.set(currentPage() - 1)"><app-icon name="chevron-left" /> Previous</button>
            <button class="btn btn-outline btn-sm" [disabled]="currentPage() >= pages()" (click)="page.set(currentPage() + 1)">Next <app-icon name="chevron-right" /></button>
          </div>
        </div>
      </section>
    </div>
  `,
  styles: [`
    :host .my-orders-page { animation-duration: 220ms; }
    :host .my-orders-page .row-in { animation-duration: 180ms; animation-delay: calc(var(--i, 0) * 18ms); }
    :host .orders-table { min-width: 780px; }
    :host .order-stage { display: inline-flex; align-items: center; gap: .45rem; white-space: nowrap; }
    :host .order-stage::before { content: ""; width: .6rem; height: .6rem; flex: 0 0 auto; border-radius: 50%; background: #9ca3af; box-shadow: 0 0 0 3px color-mix(in oklab, #9ca3af 20%, transparent); }
    :host .order-stage[data-stage="washing"]::before, :host .order-stage[data-stage="drying"]::before { background: #3b82f6; box-shadow: 0 0 0 3px color-mix(in oklab, #3b82f6 20%, transparent); }
    :host .order-stage[data-stage="ironing"]::before { background: #f59e0b; box-shadow: 0 0 0 3px color-mix(in oklab, #f59e0b 20%, transparent); }
    :host .order-stage[data-stage="ready"]::before, :host .order-stage[data-stage="collected"]::before { background: #22a55b; box-shadow: 0 0 0 3px color-mix(in oklab, #22a55b 20%, transparent); }
    :host .order-stage[data-stage="cancelled"]::before { background: #ef4444; box-shadow: 0 0 0 3px color-mix(in oklab, #ef4444 20%, transparent); }
    :host .order-link { color: var(--foreground); text-decoration: none; }
    :host .order-link:hover .strong { color: var(--primary); }
    :host .directory-state { display: flex; align-items: center; justify-content: center; gap: .65rem; min-height: 8rem; color: var(--muted-foreground); }
    :host .directory-state .spinner { width: 1rem; height: 1rem; border-color: var(--primary); border-right-color: transparent; }
    :host .error-state { flex-direction: column; color: var(--destructive); }
    @media (max-width: 620px) {
      :host .page-head { align-items: flex-start; flex-direction: column; }
      :host .card-footer { align-items: flex-start; flex-direction: column; }
      :host .card-footer .row-gap { width: 100%; justify-content: space-between; }
    }
  `],
})
export class MyOrdersComponent {
  data = inject(DataService);
  private auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  historyView = this.route.snapshot.data['orderView'] === 'history';
  query = signal('');
  status = signal('all');
  page = signal(1);
  menu = signal<string | null>(null);
  label = stageLabel;

  statusOpts: Option[] = this.historyView
    ? [
        { value: 'all', label: 'All history' },
        { value: 'collected', label: 'Collected' },
        { value: 'cancelled', label: 'Cancelled' },
      ]
    : [
        { value: 'all', label: 'All active orders' },
        { value: 'received', label: 'Received' },
        { value: 'washing', label: 'Washing' },
        { value: 'drying', label: 'Drying' },
        { value: 'ironing', label: 'Ironing' },
        { value: 'ready', label: 'Ready for pickup' },
      ];

  myOrders = computed(() => this.data.myOrders(this.auth.user()?.email ?? ''));
  viewOrders = computed(() => this.myOrders().filter(order =>
    this.historyView
      ? order.stage === 'collected' || order.stage === 'cancelled'
      : order.stage !== 'collected' && order.stage !== 'cancelled'));
  loading = computed(() => this.data.ordersLoading() || this.data.usersLoading());
  failed = computed(() => this.data.ordersError() || this.data.usersError());
  filtered = computed(() => {
    const search = this.query().trim().toLowerCase();
    const status = this.status();
    return this.viewOrders().filter(order =>
      (status === 'all' || order.stage === status) &&
      (!search || `${order.id} ${order.service} ${order.stage} ${this.paymentLabel(order.paymentMethod)}`.toLowerCase().includes(search)));
  });
  pages = computed(() => Math.max(1, Math.ceil(this.filtered().length / ORDERS_PER_PAGE)));
  currentPage = computed(() => Math.min(this.page(), this.pages()));
  paged = computed(() => this.filtered().slice((this.currentPage() - 1) * ORDERS_PER_PAGE, this.currentPage() * ORDERS_PER_PAGE));
  from = computed(() => this.filtered().length ? (this.currentPage() - 1) * ORDERS_PER_PAGE + 1 : 0);
  to = computed(() => Math.min(this.filtered().length, this.currentPage() * ORDERS_PER_PAGE));

  resultSummary(): string {
    const total = this.filtered().length;
    const noun = this.historyView ? 'historical order' : 'active order';
    return `${total} ${noun}${total === 1 ? '' : 's'} match your filters.`;
  }

  emptyMessage(): string {
    if (this.query().trim() || this.status() !== 'all') return 'No orders match. Try a different search or filter.';
    return this.historyView ? 'Completed or cancelled orders will appear here.' : 'You have no active orders right now.';
  }

  toggleMenu(id: string, e: Event) { e.stopPropagation(); this.menu.set(this.menu() === id ? null : id); }

  @HostListener('document:click') closeMenu() { this.menu.set(null); }
  @HostListener('document:keydown.escape') esc() { this.menu.set(null); }

  quantity(order: Order): string {
    const service = this.data.services().find(item => item.name === order.service);
    return `${order.items} ${service?.unitLabel ?? 'units'}`;
  }
  paymentLabel(method: string | null): string {
    return ({ CASH: 'Cash', CARD: 'Card', BANK_TRANSFER: 'Bank transfer', E_WALLET: 'E-wallet', OTHER: 'Other' } as Record<string, string>)[method ?? ''] ?? 'Not recorded';
  }
}
