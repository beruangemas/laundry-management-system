import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { DataService, Order, stageBadge, stageLabel } from '../core/data.service';
import { IconComponent } from '../ui/icon.component';

const ORDERS_PER_PAGE = 5;

@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent],
  template: `
    <div class="page my-orders-page">
      <header class="page-head">
        <div><p class="eyebrow">ORDER HISTORY</p><h1>My orders</h1><p class="muted">Track every order placed with Laundry Management.</p></div>
        <a class="btn" routerLink="/checkout"><app-icon name="plus" /> New order</a>
      </header>

      <section class="card my-orders-card" aria-labelledby="my-orders-title">
        <div class="card-header row-between">
          <div><h2 class="card-title" id="my-orders-title">Your order records</h2><p class="card-desc">{{ data.ordersLoading() ? 'Loading orders from the database…' : filtered().length + ' ' + (filtered().length === 1 ? 'order' : 'orders') }}</p></div>
          <span class="order-count"><app-icon name="shirt" [size]="15" /> {{ myOrders().length }} total</span>
        </div>

        <div class="card-content">
          <div class="input-wrap order-search">
            <span class="input-icon"><app-icon name="search" [size]="16" /></span>
            <input class="input has-icon" type="search" placeholder="Search order, service, or status" aria-label="Search your orders" [ngModel]="query()" (ngModelChange)="query.set($event); page.set(1)">
          </div>
          <div class="table-wrap">
            <table class="table orders-table">
              <thead><tr><th>Order</th><th>Service</th><th>Qty</th><th>Due date</th><th>Status</th><th>Payment</th><th class="num">Total</th><th></th></tr></thead>
              <tbody>
                @if (loading()) {
                  <tr><td colspan="8"><div class="orders-state" role="status"><span class="spinner"></span> Loading your orders…</div></td></tr>
                } @else if (failed()) {
                  <tr><td colspan="8"><div class="orders-state error-state"><span>Could not load your orders.</span>@if (data.ordersError()) { <button class="link-orange" (click)="data.refreshOrders()">Retry orders</button> } @if (data.usersError()) { <button class="link-orange" (click)="data.refreshUsers()">Retry account</button> }</div></td></tr>
                } @else {
                  @for (order of paged(); track order.id) {
                    <tr>
                      <td><a class="order-reference" [routerLink]="['/orders', order.id]"><span class="order-reference-icon"><app-icon name="shirt" [size]="15" /></span><span>{{ order.id }}</span></a></td>
                      <td>{{ order.service }}</td>
                      <td>{{ quantity(order) }}</td>
                      <td class="muted">{{ order.due || 'Not scheduled' }}</td>
                      <td><span class="badge" [class.badge-success]="order.stage === 'ready' || order.stage === 'collected'" [class.badge-info]="order.stage === 'washing' || order.stage === 'drying'" [class.badge-warning]="order.stage === 'ironing'" [class.badge-secondary]="order.stage === 'received' || order.stage === 'cancelled'">{{ label(order.stage) }}</span></td>
                      <td>{{ paymentLabel(order.paymentMethod) }}</td>
                      <td class="num strong">RM {{ order.total.toFixed(2) }}</td>
                      <td><a class="btn btn-outline btn-sm" [routerLink]="['/orders', order.id]">View <app-icon name="chevron-right" [size]="14" /></a></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="8" class="empty-row">{{ query().trim() ? 'No orders match your search.' : 'You do not have any order records yet.' }}</td></tr>
                  }
                }
              </tbody>
            </table>
          </div>
        </div>

        <footer class="card-footer row-between">
          <span class="muted small">Showing {{ from() }}–{{ to() }} of {{ filtered().length }}</span>
          <div class="row-gap">
            <button class="btn btn-outline btn-sm" [disabled]="currentPage() === 1" (click)="page.set(currentPage() - 1)"><app-icon name="chevron-left" /> Previous</button>
            <span class="muted small page-count">Page {{ currentPage() }} of {{ pages() }}</span>
            <button class="btn btn-outline btn-sm" [disabled]="currentPage() >= pages()" (click)="page.set(currentPage() + 1)">Next <app-icon name="chevron-right" /></button>
          </div>
        </footer>
      </section>
    </div>
  `,
  styles: [`
    :host .my-orders-page { display: grid; gap: 1rem; }
    :host .page-head { margin-bottom: 0; }
    :host .page-head .eyebrow { margin-bottom: .25rem; }
    :host .page-head h1 { margin: 0; }
    :host .page-head p:last-child { margin-top: .3rem; }
    :host .my-orders-card .card-header { align-items: center; padding-bottom: 1rem; }
    :host .my-orders-card .card-desc { margin-top: .35rem; }
    :host .order-count { display: inline-flex; align-items: center; gap: .4rem; padding: .4rem .65rem; border-radius: 999px; color: var(--primary); background: color-mix(in oklab, var(--primary) 10%, transparent); font-size: .8rem; font-weight: 600; }
    :host .order-search { width: min(100%, 28rem); margin-bottom: 1rem; }
    :host .orders-table { min-width: 780px; }
    :host .orders-table td { height: 4rem; }
    :host .order-reference { display: inline-flex; align-items: center; gap: .55rem; color: var(--foreground); font-weight: 600; }
    :host .order-reference:hover { color: var(--primary); }
    :host .order-reference-icon { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: 8px; color: var(--primary); background: color-mix(in oklab, var(--primary) 13%, transparent); }
    :host .orders-state { display: flex; align-items: center; justify-content: center; gap: .75rem; padding: 2rem 1rem; color: var(--muted-foreground); }
    :host .orders-state.error-state { color: var(--destructive); }
    :host .page-count { padding: 0 .25rem; white-space: nowrap; }
    @media (max-width: 620px) {
      :host .page-head { align-items: flex-start; flex-direction: column; }
      :host .my-orders-card .card-header { align-items: flex-start; flex-direction: column; }
      :host .card-footer { align-items: flex-start; flex-direction: column; }
      :host .card-footer .row-gap { width: 100%; justify-content: space-between; }
    }
  `],
})
export class MyOrdersComponent {
  data = inject(DataService);
  private auth = inject(AuthService);
  query = signal('');
  page = signal(1);
  label = stageLabel;

  myOrders = computed(() => this.data.myOrders(this.auth.user()?.email ?? ''));
  loading = computed(() => this.data.ordersLoading() || this.data.usersLoading());
  failed = computed(() => this.data.ordersError() || this.data.usersError());
  filtered = computed(() => {
    const search = this.query().trim().toLowerCase();
    return this.myOrders().filter(order => !search || `${order.id} ${order.service} ${order.stage} ${this.paymentLabel(order.paymentMethod)}`.toLowerCase().includes(search));
  });
  pages = computed(() => Math.max(1, Math.ceil(this.filtered().length / ORDERS_PER_PAGE)));
  currentPage = computed(() => Math.min(this.page(), this.pages()));
  paged = computed(() => this.filtered().slice((this.currentPage() - 1) * ORDERS_PER_PAGE, this.currentPage() * ORDERS_PER_PAGE));
  from = computed(() => this.filtered().length ? (this.currentPage() - 1) * ORDERS_PER_PAGE + 1 : 0);
  to = computed(() => Math.min(this.filtered().length, this.currentPage() * ORDERS_PER_PAGE));

  quantity(order: Order): string {
    const service = this.data.services().find(item => item.name === order.service);
    return `${order.items} ${service?.unitLabel ?? 'units'}`;
  }
  paymentLabel(method: string | null): string {
    return ({ CASH: 'Cash', CARD: 'Card', BANK_TRANSFER: 'Bank transfer', E_WALLET: 'E-wallet', OTHER: 'Other' } as Record<string, string>)[method ?? ''] ?? 'Not recorded';
  }
}
