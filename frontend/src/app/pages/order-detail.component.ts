import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { DataService, STAGES, stageLabel } from '../core/data.service';
import { IconComponent } from '../ui/icon.component';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [RouterLink, IconComponent],
  template: `
    <div class="page order-detail-page">
      <a class="btn btn-outline" routerLink="/dashboard"><app-icon name="arrow-left" /> Back to dashboard</a>

      @if (loading()) {
        <section class="card order-state" role="status"><span class="spinner"></span> Loading order record…</section>
      } @else if (failed()) {
        <section class="card order-state error-state" role="alert">
          <span>Could not load this order record.</span>
          @if (data.ordersError()) { <button class="link-orange" (click)="data.refreshOrders()">Retry orders</button> }
          @if (isCustomer() && data.usersError()) { <button class="link-orange" (click)="data.refreshUsers()">Retry customer access</button> }
        </section>
      } @else if (order(); as record) {
        <header class="order-hero">
          <div class="order-identity">
            <span class="order-mark"><app-icon name="shirt" [size]="22" /></span>
            <div><p class="eyebrow">ORDER RECORD</p><h1>{{ record.id }}</h1><p class="muted">Laundry order summary</p></div>
          </div>
          <span class="order-status" [class.status-done]="record.stage === 'ready' || record.stage === 'collected'" [class.status-cancelled]="record.stage === 'cancelled'"><i></i>{{ label(record.stage) }}</span>
        </header>

        <section class="card tracking-card" aria-labelledby="tracking-title">
          <div class="tracking-heading"><div><h2 id="tracking-title">Order progress</h2><p class="muted small">Follow your laundry through each step.</p></div><span class="tracking-current">{{ label(record.stage) }}</span></div>
          @if (record.stage === 'cancelled') {
            <div class="cancelled-message"><app-icon name="x" [size]="16" /> This order was cancelled.</div>
          } @else {
            <div class="order-progress" aria-label="Order progress steps">
              <div class="order-progress-line"><i [style.width.%]="progressPercent()"></i></div>
              @for (stage of progressStages; track stage.key; let i = $index) {
                <div class="progress-step" [class.complete]="i < progressIndex()" [class.current]="i === progressIndex()">
                  <span class="progress-dot">@if (i < progressIndex()) { <app-icon name="check" [size]="14" /> } @else { {{ i + 1 }} }</span>
                  <span>{{ stage.label }}</span>
                </div>
              }
            </div>
          }
        </section>

        <div class="order-info-grid">
          <section class="card info-card">
            <span class="info-icon"><app-icon name="card" [size]="17" /></span>
            <span class="info-label">Payment method</span>
            <strong>{{ paymentMethodLabel(record.paymentMethod) }}</strong>
            <span class="info-note">{{ record.amountPaid == null ? 'No payment recorded' : 'Paid RM ' + record.amountPaid.toFixed(2) }}</span>
          </section>
          <section class="card info-card">
            <span class="info-icon"><app-icon name="shirt" [size]="17" /></span>
            <span class="info-label">Laundry service</span>
            <strong>{{ record.service }}</strong>
            <span class="info-note">{{ record.items }} items</span>
          </section>
          <section class="card info-card">
            <span class="info-icon"><app-icon name="calendar" [size]="17" /></span>
            <span class="info-label">Due date</span>
            <strong>{{ record.due || 'Not scheduled' }}</strong>
            <span class="info-note">Estimated completion</span>
          </section>
          <section class="card total-card">
            <div><span class="info-label">Order total</span><span class="info-note">Final amount for this order</span></div>
            <strong>RM {{ record.total.toFixed(2) }}</strong>
          </section>
        </div>
      } @else {
        <section class="card order-state">
          <h1>Order not found</h1>
          <p class="muted">This order does not exist or is not available to your account.</p>
          <a class="link-orange" routerLink="/dashboard">Return to dashboard</a>
        </section>
      }
    </div>
  `,
  styles: [`
    :host .order-detail-page > .btn { margin-bottom: 1rem; }
    :host .order-state { display: flex; align-items: center; gap: .75rem; padding: 1.5rem; }
    :host .order-hero { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.5rem; margin-bottom: 1rem; border: 1px solid var(--border); border-radius: 20px; background: radial-gradient(100% 120% at 100% 0%, color-mix(in oklab, var(--primary) 12%, transparent), transparent 58%), var(--card); }
    :host .order-identity { display: flex; align-items: center; gap: 1rem; min-width: 0; }
    :host .order-mark, :host .info-icon { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; flex: 0 0 auto; border-radius: 12px; color: var(--primary); background: color-mix(in oklab, var(--primary) 13%, transparent); }
    :host .order-hero .eyebrow { margin: 0 0 .25rem; }
    :host .order-hero h1 { margin: 0; font-size: clamp(1.5rem, 3vw, 2rem); letter-spacing: -.035em; }
    :host .order-hero p:last-child { margin: .25rem 0 0; }
    :host .order-status { display: inline-flex; align-items: center; gap: .5rem; padding: .45rem .75rem; border-radius: 999px; color: var(--primary); background: color-mix(in oklab, var(--primary) 12%, transparent); font-size: .8125rem; font-weight: 600; white-space: nowrap; }
    :host .order-status i { width: .5rem; height: .5rem; border-radius: 50%; background: currentColor; }
    :host .order-status.status-done { color: var(--success); background: color-mix(in oklab, var(--success) 13%, transparent); }
    :host .order-status.status-cancelled { color: var(--muted-foreground); background: var(--muted); }
    :host .tracking-card { padding: 1.25rem 1.5rem 1.5rem; margin-bottom: 1rem; }
    :host .tracking-heading { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
    :host .tracking-heading h2 { margin: 0; font-size: 1rem; }
    :host .tracking-heading p { margin: .25rem 0 0; }
    :host .tracking-current { font-size: .8125rem; font-weight: 600; }
    :host .order-progress { position: relative; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .25rem; padding-top: 1.25rem; }
    :host .order-progress-line { position: absolute; top: 2.25rem; left: 8.3%; right: 8.3%; height: 2px; background: var(--border); }
    :host .order-progress-line i { display: block; height: 100%; background: var(--primary); transition: width .35s ease; }
    :host .progress-step { position: relative; z-index: 1; display: grid; justify-items: center; align-content: start; gap: .45rem; color: var(--muted-foreground); font-size: .72rem; text-align: center; }
    :host .progress-dot { display: grid; place-items: center; width: 2rem; height: 2rem; border: 2px solid var(--border); border-radius: 50%; background: var(--card); font-weight: 600; }
    :host .progress-step.complete .progress-dot { color: var(--primary-foreground); background: var(--primary); border-color: var(--primary); }
    :host .progress-step.current { color: var(--foreground); font-weight: 600; }
    :host .progress-step.current .progress-dot { color: var(--primary); border-color: var(--primary); box-shadow: 0 0 0 4px color-mix(in oklab, var(--primary) 13%, transparent); }
    :host .cancelled-message { display: flex; align-items: center; gap: .5rem; margin-top: 1rem; padding: .75rem; border-radius: 10px; color: var(--muted-foreground); background: var(--muted); font-size: .875rem; }
    :host .order-info-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
    :host .info-card { display: grid; justify-items: start; align-content: start; gap: .45rem; min-height: 10rem; padding: 1.25rem; }
    :host .info-icon { width: 2.25rem; height: 2.25rem; border-radius: 9px; }
    :host .info-label { color: var(--muted-foreground); font-size: .8rem; }
    :host .info-card strong { font-size: 1rem; overflow-wrap: anywhere; }
    :host .info-note { color: var(--muted-foreground); font-size: .8125rem; }
    :host .total-card { grid-column: span 3; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1.25rem 1.5rem; background: var(--pill-bg); color: var(--pill-fg); }
    :host .total-card > div { display: grid; gap: .25rem; }
    :host .total-card .info-label, :host .total-card .info-note { color: inherit; opacity: .7; }
    :host .total-card strong { color: var(--primary); font-size: 1.6rem; font-variant-numeric: tabular-nums; }
    @media (max-width: 760px) {
      :host .order-info-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      :host .total-card { grid-column: span 2; }
      :host .order-progress { grid-template-columns: repeat(3, minmax(0, 1fr)); row-gap: 1rem; }
      :host .order-progress-line { display: none; }
    }
    @media (max-width: 520px) {
      :host .order-hero { align-items: flex-start; flex-direction: column; padding: 1.1rem; }
      :host .tracking-card { padding: 1rem; }
      :host .order-info-grid { grid-template-columns: 1fr; }
      :host .total-card { grid-column: auto; }
    }
  `],
})
export class OrderDetailComponent {
  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);
  data = inject(DataService);
  label = stageLabel;
  progressStages = STAGES.filter(stage => stage.key !== 'cancelled');
  paymentMethodLabel(method: string | null): string {
    return ({ CASH: 'Cash', CARD: 'Card', BANK_TRANSFER: 'Bank transfer', E_WALLET: 'E-wallet', OTHER: 'Other' } as Record<string, string>)[method ?? ''] ?? 'Not recorded';
  }

  isCustomer = computed(() => this.auth.user()?.role === 'customer');
  loading = computed(() => this.data.ordersLoading() || (this.isCustomer() && this.data.usersLoading()));
  failed = computed(() => this.data.ordersError() || (this.isCustomer() && this.data.usersError()));
  order = computed(() => {
    const order = this.data.orders().find(candidate => candidate.id === this.route.snapshot.paramMap.get('id'));
    if (!order) return null;
    if (!this.isCustomer()) return order;
    return this.data.myOrders(this.auth.user()?.email ?? '').some(candidate => candidate.id === order.id) ? order : null;
  });
  progressIndex = computed(() => this.progressStages.findIndex(stage => stage.key === this.order()?.stage));
  progressPercent = computed(() => Math.max(0, this.progressIndex()) / (this.progressStages.length - 1) * 100);
}
