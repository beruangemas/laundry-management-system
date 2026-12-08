import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { DataService, Order, STAGES, stageLabel } from '../core/data.service';
import { CountUpDirective } from '../ui/count-up.directive';
import { DatePickerComponent } from '../ui/date-picker.component';
import { IconComponent } from '../ui/icon.component';
import { Option, SelectComponent } from '../ui/select.component';

const CUSTOMER_ORDERS_PER_PAGE = 5;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, CountUpDirective, DatePickerComponent, SelectComponent],
  template: `
    <!-- Greeting row (shared) -->
    <div class="hero">
      <div class="date"><b>{{ day }}</b><span>{{ weekday }},<br>{{ month }}</span></div>
      <a class="btn btn-dark btn-pill" [routerLink]="admin() ? '/users' : '/orders'">{{ admin() ? 'Show my users' : 'Show my orders' }} <app-icon name="arrow-right" /></a>
      <app-date-picker variant="icon" ariaLabel="Choose dashboard date" [(ngModel)]="dashboardDate" />
      <div class="hello">
        <h1>Hey, {{ greetingName() }} 👋</h1>
        <p class="muted">{{ admin() ? 'Your whole shop, one glance.' : 'Track your laundry or book a pickup.' }}</p>
      </div>
      <button class="icon-circle dark" aria-label="Voice order" title="Voice order"><app-icon name="mic" /></button>
    </div>
    @if (data.ordersLoading()) { <p class="muted small" role="status">Loading orders from the database…</p> }
    @if (data.ordersError()) { <p class="field-error" role="alert">Could not load orders. <button class="link-orange" (click)="data.refreshOrders()">Retry</button></p> }
    @if (admin() && data.usersError()) { <p class="field-error" role="alert">Could not load employee totals. <button class="link-orange" (click)="data.refreshUsers()">Retry</button></p> }
    @if (admin() && data.locationsError()) { <p class="field-error" role="alert">Could not load shop locations. <button class="link-orange" (click)="data.refreshLocations()">Retry</button></p> }

    @if (admin()) {
      <!-- ================= ADMIN ================= -->
      <div class="bento">
        <div class="tile c5" style="--i:0">
          <div class="location-header">
            <span class="dots-2"><i></i><i></i></span>
            <ui-select class="location-select" [compact]="true" [options]="locationOptions()" [(ngModel)]="selectedLocationId" ariaLabel="Report location" />
          </div>
          <div class="acct-title">{{ selectedLocationName() }}</div>
          <p class="muted small">{{ reportOpenCount() }} active orders recorded</p>
          <div class="row-gap" style="margin:.9rem 0 .75rem">
            <a class="btn btn-dark btn-pill" routerLink="/users" [queryParams]="{add: 1}">Add user</a>
            <a class="btn btn-outline btn-pill" routerLink="/users">Users</a>
          </div>
          <div class="row-between small"><span class="muted">Employees (all locations) <b class="fg">{{ activeEmployees() }}</b></span><a class="link-orange" routerLink="/users">Manage</a></div>
        </div>

        <div class="tile c4 order-overview-tile" style="--i:1">
          <div class="row-between"><span class="muted">Recorded order value</span></div>
          <div class="big">RM <span [countUp]="reportRevenue()" [decimals]="2"></span></div>
          <div class="row-between" style="margin-top:.6rem"><span class="muted">Orders in database</span></div>
          <div class="big order-count"><span [countUp]="reportOrders().length"></span></div>
          <a class="link-orange small order-analytics" routerLink="/users">View full analytics <app-icon name="arrow-right" [size]="12" /></a>
        </div>

        <div class="tile c3 center-tile" style="--i:2">
          <span class="lock-circle"><app-icon name="lock" [size]="18" /></span>
          <b>Quality check</b>
          <p class="muted small">Nothing goes out until it's checked.</p>
        </div>

        <div class="tile c4" style="--i:3">
          <div class="row-between"><b>Order records</b><span class="muted small">All time</span></div>
          <div class="kv"><span>Open orders</span><b>{{ reportOpenCount() }}</b></div>
          <div class="kv"><span>Ready for pickup</span><b>{{ stageN('ready') }}</b></div>
          <div class="kv"><span>Collected</span><b>{{ stageN('collected') }}</b></div>
          <div class="row-between small muted" style="margin-top:.5rem"><span></span><span>{{ reportOrders().length }} orders in database</span></div>
        </div>

        <div class="tile c3 center-tile" style="--i:4">
          <span class="lock-circle"><app-icon name="shirt" [size]="18" /></span>
          <b>{{ reportOpenCount() }} open orders</b>
          <p class="muted small">Orders not yet ready for pickup.</p>
        </div>

        <div class="tile c5 revenue-summary-tile" style="--i:5">
          <div class="row-between">
            <span class="icon-tint"><app-icon name="trend" [size]="16" /></span>
            <button class="icon-plain" aria-label="More"><app-icon name="more" /></button>
          </div>
          <div class="big">RM <span [countUp]="reportRevenue()" [decimals]="2"></span></div>
          @if (data.ordersLoading()) {
            <div class="spark-loading" aria-hidden="true"><i></i></div>
          } @else {
            <svg class="spark" viewBox="0 0 200 56" preserveAspectRatio="none" aria-hidden="true"><path [attr.d]="orderValuePath()" /></svg>
          }
          <div class="row-between small services-summary"><span><b>Services</b> <span class="muted">{{ data.services().length }} active in catalog</span></span></div>
        </div>
      </div>

      <!-- On-time panel -->
      <section class="panel-dark">
        <div class="pd-left">
          <span class="pd-kicker"><span class="pd-dot"></span> ORDER STATUS SUMMARY</span>
          <h2>{{ reportOrders().length }} orders loaded for {{ selectedLocationName() }}</h2>
          <p>Delivery punctuality is not recorded in the current database schema.</p>
          <div class="pd-nums">
            <div><b>{{ reportOpenCount() }}</b><small>open</small></div><div><b>{{ stageN('ready') }}</b><small>ready</small></div><div><b>{{ stageN('received') }}</b><small>received</small></div>
          </div>
        </div>
        <div class="pd-right">
          <div class="pd-legend"><span>ONE SQUARE PER ORDER</span><span><i class="sq-key"></i>Saved order <i class="sq-key red"></i>Cancelled</span></div>
          <div class="squares" role="list" aria-label="Saved orders colored by current status">
            @for (o of reportOrders(); track o.id; let i = $index) {
              <i role="listitem" [class.cancelled]="o.stage === 'cancelled'" [style.--i]="i" [title]="o.id + ' · ' + label(o.stage)" [attr.aria-label]="o.id + ', ' + label(o.stage)"></i>
            }
          </div>
        </div>
      </section>

      <div class="bento">
        <div class="tile c5" style="--i:0">
          <div class="row-between"><b>Orders by service</b></div>
          <div class="bubbles">
            @for (service of serviceBreakdown(); track service.name) { <div class="row-between"><span>{{ service.name }}</span><b>{{ service.count }}</b></div> }
            @if (serviceBreakdown().length === 0) { <p class="muted small">Service order totals will appear when orders are recorded.</p> }
          </div>
        </div>

        <div class="tile c14" style="--i:1">
          <div class="row-between">
            <b class="tile-title">Order manager</b>
            <div class="row-gap"><button class="icon-plain" aria-label="More"><app-icon name="more" /></button><button class="icon-plain" aria-label="Refresh"><app-icon name="refresh" /></button><button class="btn btn-outline btn-sm btn-pill"><app-icon name="filter" [size]="14" /> Filters</button></div>
          </div>
          <div class="mgr-search">
            <div class="search-field"><app-icon name="search" [size]="16" /><input class="input" placeholder="Search orders…" [ngModel]="oq()" (ngModelChange)="oq.set($event)" aria-label="Search orders"></div>
            <div class="seg">
              <button [class.on]="tab() === 'all'" (click)="tab.set('all')">All</button>
              <button [class.on]="tab() === 'ready'" (click)="tab.set('ready')">Ready</button>
              <button [class.on]="tab() === 'progress'" (click)="tab.set('progress')">Needs a look</button>
            </div>
          </div>
          <div class="mgr">
            <div class="mgr-stat">
              <b class="big"><span [countUp]="reportOrders().length"></span></b>
              <span class="muted small">orders in your shop</span>
              <div class="mini-bars">
                @for (s of reportStageCounts(); track s.key; let i = $index) { <i [style.height.%]="s.n / maxStage() * 100" [style.animation-delay.ms]="i * 70" [title]="s.label + ': ' + s.n"></i> }
              </div>
            </div>
            <div class="mgr-list">
              <b>Recent orders</b>
              @for (o of managed(); track o.id; let i = $index) {
                <a class="li" [routerLink]="['/orders', o.id]" [style.--i]="i" [attr.aria-label]="'View order ' + o.id + ', ' + o.customer + ', ' + o.service">
                  <span class="li-ic" [class.ready]="o.stage === 'ready'"><app-icon name="shirt" [size]="14" /></span>
                  <span class="li-text">{{ o.id }} · {{ o.customer }} · {{ o.service }}</span>
                  <app-icon name="chevron-right" [size]="14" />
                </a>
              } @empty { <p class="muted small">Nothing matches.</p> }
            </div>
            <div class="setup">
              <b>Shop setup</b>
              <p class="muted small">Finish these to go fully live.</p>
              <ul>
                <li><i></i> Add a delivery driver</li><li><i></i> Connect Touch 'n Go</li><li><i></i> Print the counter QR code</li>
              </ul>
              <a class="btn btn-pill btn-sm" routerLink="/users">Manage</a>
            </div>
          </div>
        </div>

        <div class="tile c5" style="--i:2">
          <div class="row-between"><span></span><button class="icon-plain" aria-label="More"><app-icon name="more" /></button></div>
          <div class="kv"><span>Ready for pickup</span><b><span [countUp]="stageN('ready')"></span></b></div>
          <div class="kv"><span>Due today</span><b><span [countUp]="reportDueToday()"></span></b></div>
          <div class="kv"><span>Cancelled orders</span><b><span [countUp]="stageN('cancelled')"></span></b></div>
        </div>
      </div>
    } @else {
      <!-- ================= CUSTOMER ================= -->
      <div class="bento">
        <div class="tile c5" style="--i:0">
          <div class="row-between"><span class="dots-2"><i></i><i></i></span><span class="chip-static">Member</span></div>
          <div class="acct-title">{{ firstName() }}'s laundry</div>
          <p class="muted small">{{ auth.user()?.email }}</p>
          <div class="row-gap" style="margin:.9rem 0 .75rem">
            <a class="btn btn-dark btn-pill" routerLink="/checkout">New order</a>
            <a class="btn btn-outline btn-pill" routerLink="/orders/history">History</a>
          </div>
          <div class="row-between small"><span class="muted">Orders recorded <b class="fg">{{ mine().length }}</b></span><a class="link-orange" routerLink="/checkout">Book service</a></div>
        </div>

        <div class="tile c4" style="--i:1">
          <div class="row-between"><span class="muted">Total order value</span></div>
          <div class="big">RM <span [countUp]="spent()" [decimals]="2"></span></div>
          <div class="row-between" style="margin-top:.6rem"><span class="muted">Orders</span><span class="chip-static">{{ mine().length }} total</span></div>
          <div class="big sm"><span [countUp]="mine().length"></span></div>
          <a class="link-orange small" routerLink="/checkout">Book another <app-icon name="arrow-right" [size]="12" /></a>
        </div>

        <div class="tile c3 center-tile" style="--i:2">
          <span class="lock-circle"><app-icon name="shirt" [size]="18" /></span>
          <b>Active orders</b>
          <p class="muted small">{{ progressN() }} currently being processed.</p>
        </div>

        <div class="tile c4" style="--i:3">
          <div class="row-between"><b>Your order history</b><span class="muted small">All time</span></div>
          <div class="row-between small muted" style="margin-top:1rem"><span>Saved orders</span><b class="fg">{{ mine().length }}</b></div>
          <div class="row-between small muted" style="margin-top:.5rem"><span>Ready for pickup</span><b class="fg">{{ readyN() }}</b></div>
          <div class="row-between small muted" style="margin-top:.5rem"><span>Collected</span><b class="fg">{{ completedN() }}</b></div>
        </div>

        <div class="tile c3 center-tile" style="--i:4">
          <span class="lock-circle"><app-icon name="shirt" [size]="18" /></span>
          <b>{{ readyN() }} ready for pickup</b>
          <p class="muted small">Loyalty rewards are not stored in the current database.</p>
        </div>

        <div class="tile c5" style="--i:5">
          <div class="row-between"><span class="icon-tint"><app-icon name="trend" [size]="16" /></span><button class="icon-plain" aria-label="More"><app-icon name="more" /></button></div>
          <div class="big">RM <span [countUp]="spent()" [decimals]="2"></span></div>
          <svg class="spark" viewBox="0 0 200 56" preserveAspectRatio="none" aria-hidden="true"><path [attr.d]="customerValuePath()" pathLength="1" /></svg>
          <div class="row-between small"><span><b>Order value</b> <span class="muted">From saved orders</span></span></div>
        </div>
      </div>

      <div class="bento customer-detail-bento">
        <div class="tile c5" style="--i:0">
          <div class="row-between"><b>Orders by service</b></div>
          <div class="bubbles">
            @for (service of myServiceBreakdown(); track service.name) { <div class="row-between"><span>{{ service.name }}</span><b>{{ service.count }}</b></div> }
            @if (myServiceBreakdown().length === 0) { <p class="muted small">No service orders are saved yet.</p> }
          </div>
        </div>

        <div class="tile c14" style="--i:1">
          <div class="row-between"><b class="tile-title">Your orders</b><span class="muted small">{{ mine().length }} orders</span></div>
          @if (active(); as o) {
            <div class="active-order">
              <div class="row-between"><div><b>{{ o.id }}</b> <span class="muted">· {{ o.service }} · {{ o.items }} items</span></div><span class="muted small"><app-icon name="clock" [size]="13" /> Ready by {{ o.due }}</span></div>
              <div class="tracker">
                <div class="tracker-line"><div class="tracker-fill" [style.width.%]="idx() / (stages.length - 1) * 100"></div></div>
                @for (s of stages; track s.key; let i = $index) {
                  <div class="tracker-step" [class.done]="i < idx()" [class.current]="i === idx()">
                    <span class="dot">@if (i < idx()) { <app-icon name="check" [size]="14" /> } @else { {{ i + 1 }} }</span>
                    <span class="tlabel">{{ s.label }}</span>
                  </div>
                }
              </div>
            </div>
          } @else {
            <p class="muted" style="padding:1rem 0">No active orders right now.</p>
          }
          <div class="mgr-list wide">
            @for (o of pagedMine(); track o.id; let i = $index) {
              <a class="li order-link" [style.--i]="i" [routerLink]="['/orders', o.id]" [attr.aria-label]="'View order ' + o.id + ' details'">
                <span class="li-ic" [class.ready]="o.stage === 'ready'"><app-icon name="shirt" [size]="14" /></span>
                <span class="li-text">{{ o.id }} · {{ o.service }} · {{ o.due }}</span>
                <span class="muted small">{{ label(o.stage) }} · RM {{ o.total.toFixed(2) }}</span>
                <app-icon name="chevron-right" [size]="14" />
              </a>
            } @empty { <p class="muted small">No orders found.</p> }
            <div class="order-pagination" aria-label="Your orders pagination">
              <span class="muted small">Showing {{ mineFrom() }}–{{ mineTo() }} of {{ mine().length }}</span>
              <div class="row-gap">
                <button class="btn btn-outline btn-sm" [disabled]="customerCurrentPage() === 1" (click)="customerPage.set(customerCurrentPage() - 1)"><app-icon name="chevron-left" /> Previous</button>
                <button class="btn btn-outline btn-sm" [disabled]="customerCurrentPage() >= customerPages()" (click)="customerPage.set(customerCurrentPage() + 1)">Next <app-icon name="chevron-right" /></button>
              </div>
            </div>
          </div>
        </div>

        <div class="tile c5" style="--i:2">
          <div class="row-between"><span></span><button class="icon-plain" aria-label="More"><app-icon name="more" /></button></div>
          <div class="kv"><span>In progress</span><b><span [countUp]="progressN()"></span></b></div>
          <div class="kv"><span>Ready for pickup</span><b><span [countUp]="readyN()"></span></b></div>
          <div class="kv"><span>Collected</span><b><span [countUp]="completedN()"></span></b></div>
        </div>
      </div>
    }
  `,
  styles: [`
    :host .tile {
      animation-duration: 240ms;
      animation-delay: calc(var(--i, 0) * 30ms);
    }
    :host .bubbles { display: flex; flex-direction: column; align-items: stretch; justify-content: flex-start; gap: .8rem; height: auto; min-height: 150px; }
    :host .customer-detail-bento { align-items: start; }
    :host .location-header { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 58%); align-items: center; gap: .75rem; width: 100%; min-width: 0; }
    :host .location-header .dots-2 { grid-column: 1; }
    :host .location-select { display: block; grid-column: 2; justify-self: stretch; width: 100%; min-width: 0; }
    :host .revenue-summary-tile { display: flex; flex-direction: column; min-width: 0; }
    :host .revenue-summary-tile .spark { display: block; flex: 1 0 4rem; align-self: stretch; width: 100%; min-width: 0; }
    :host .revenue-summary-tile .services-summary { margin-top: auto; }
    :host .order-overview-tile { display: flex; flex-direction: column; min-width: 0; }
    :host .order-overview-tile .order-count { margin: .15rem 0 .5rem; font-size: 2.7rem; line-height: 1; }
    :host .order-overview-tile .order-analytics { width: fit-content; margin-top: auto; padding-top: .75rem; }
    :host .order-pagination { display: flex; align-items: center; justify-content: space-between; gap: .75rem; padding-top: .75rem; margin-top: .25rem; border-top: 1px solid var(--border); }
    :host .order-link { color: inherit; text-decoration: none; }
    @media (max-width: 520px) {
      :host .order-pagination { align-items: flex-start; flex-direction: column; }
      :host .order-pagination .row-gap { width: 100%; justify-content: space-between; }
    }
  `],
})
export class DashboardComponent {
  data = inject(DataService); auth = inject(AuthService);
  stages = STAGES.filter(stage => stage.key !== 'collected' && stage.key !== 'cancelled'); label = stageLabel;
  now = new Date();
  day = this.now.getDate();
  weekday = this.now.toLocaleDateString('en-US', { weekday: 'short' });
  month = this.now.toLocaleDateString('en-US', { month: 'long' });
  dashboardDate = this.now.toISOString().slice(0, 10);

  tab = signal<'all' | 'ready' | 'progress'>('all'); oq = signal('');
  selectedLocationId = signal('all');
  locationOptions = computed<Option[]>(() => [
    { value: 'all', label: 'All locations' },
    ...this.data.locations().map(location => ({ value: String(location.id), label: location.active ? location.name : `${location.name} (inactive)` })),
  ]);
  selectedLocationName = computed(() => {
    const selected = this.selectedLocationId();
    return selected === 'all'
      ? 'All locations'
      : this.data.locations().find(location => String(location.id) === selected)?.name ?? 'Laundry overview';
  });
  reportOrders = computed(() => {
    const selected = this.selectedLocationId();
    return selected === 'all'
      ? this.data.orders()
      : this.data.orders().filter(order => order.locationId === Number(selected));
  });
  reportOpenCount = computed(() => this.reportOrders().filter(order => !['ready', 'collected', 'cancelled'].includes(order.stage)).length);
  reportRevenue = computed(() => this.reportOrders().reduce((total, order) => total + order.total, 0));
  reportStageCounts = computed(() => STAGES.map(stage => ({
    ...stage,
    n: this.reportOrders().filter(order => order.stage === stage.key).length,
  })));
  reportDueToday = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return this.reportOrders().filter(order => order.due === today && !['ready', 'collected', 'cancelled'].includes(order.stage)).length;
  });

  admin = computed(() => this.auth.user()?.role === 'admin');
  firstName = computed(() => (this.auth.user()?.name ?? '').split(' ')[0]);
  greetingName = computed(() => {
    const names = (this.auth.user()?.name ?? '').trim().split(/\s+/).filter(Boolean);
    return names.length > 1 ? names[1] : names[0] ?? '';
  });
  maxStage = computed(() => Math.max(1, ...this.reportStageCounts().map(s => s.n)));
  stageN = (k: string) => this.reportOrders().filter(o => o.stage === k).length;
  activeEmployees = computed(() => {
    const employees = this.data.users().filter(user => user.role === 'admin' || user.role === 'staff');
    return `${employees.filter(user => user.status === 'active').length}/${employees.length}`;
  });
  serviceBreakdown = computed(() => {
    const totals = new Map<string, number>();
    for (const order of this.reportOrders()) {
      for (const service of order.service.split(',').map(name => name.trim()).filter(Boolean)) {
        totals.set(service, (totals.get(service) ?? 0) + 1);
      }
    }
    return [...totals].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  });
  myServiceBreakdown = computed(() => {
    const totals = new Map<string, number>();
    for (const order of this.mine()) {
      for (const service of order.service.split(',').map(name => name.trim()).filter(Boolean)) {
        totals.set(service, (totals.get(service) ?? 0) + 1);
      }
    }
    return [...totals].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  });
  managed = computed(() => {
    const q = this.oq().toLowerCase().trim();
    return this.reportOrders().filter(o =>
      (this.tab() === 'all' || (this.tab() === 'ready' ? o.stage === 'ready' : !['ready', 'collected', 'cancelled'].includes(o.stage) && o.stage === 'received')) &&
      (!q || (o.id + o.customer + o.service).toLowerCase().includes(q))).slice(0, 6);
  });

  mine = computed<Order[]>(() => this.data.myOrders(this.auth.user()?.email ?? ''));
  customerPage = signal(1);
  customerPages = computed(() => Math.max(1, Math.ceil(this.mine().length / CUSTOMER_ORDERS_PER_PAGE)));
  customerCurrentPage = computed(() => Math.min(this.customerPage(), this.customerPages()));
  pagedMine = computed(() => {
    const start = (this.customerCurrentPage() - 1) * CUSTOMER_ORDERS_PER_PAGE;
    return this.mine().slice(start, start + CUSTOMER_ORDERS_PER_PAGE);
  });
  mineFrom = computed(() => this.mine().length ? (this.customerCurrentPage() - 1) * CUSTOMER_ORDERS_PER_PAGE + 1 : 0);
  mineTo = computed(() => Math.min(this.mine().length, this.customerCurrentPage() * CUSTOMER_ORDERS_PER_PAGE));
  active = computed(() => this.mine().find(o => !['ready', 'collected', 'cancelled'].includes(o.stage)));
  idx = computed(() => this.stages.findIndex(s => s.key === this.active()?.stage));
  spent = computed(() => this.mine().reduce((a, o) => a + o.total, 0));
  progressN = computed(() => this.mine().filter(o => !['ready', 'collected', 'cancelled'].includes(o.stage)).length);
  readyN = computed(() => this.mine().filter(o => o.stage === 'ready').length);
  completedN = computed(() => this.mine().filter(o => o.stage === 'collected').length);
  orderValuePath = computed(() => valueSparkline(this.reportOrders().map(order => order.total).reverse()));
  customerValuePath = computed(() => valueSparkline(this.mine().map(order => order.total).reverse()));

  private locationDefaultApplied = false;

  constructor() {
    effect(() => {
      const locations = this.data.locations();
      if (!this.locationDefaultApplied && locations.length) {
        this.locationDefaultApplied = true;
        this.selectedLocationId.set(String(locations[0].id));
      }
    });
  }
}

function valueSparkline(values: number[], width = 200, height = 56): string {
  if (!values.length) return `M0,${height - 4} L${width},${height - 4}`;
  const xs = values.map((_, i) => values.length === 1 ? width / 2 : (i * width) / (values.length - 1));
  const min = Math.min(...values), max = Math.max(...values);
  const ys = values.map(value => height - 4 - ((value - min) / (max - min || 1)) * (height - 12));
  let path = `M${xs[0]},${ys[0]}`;
  for (let i = 1; i < values.length; i++) {
    const center = (xs[i - 1] + xs[i]) / 2;
    path += ` C${center},${ys[i - 1]} ${center},${ys[i]} ${xs[i]},${ys[i]}`;
  }
  return path;
}

