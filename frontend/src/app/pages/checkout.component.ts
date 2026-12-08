import { Component, effect, inject, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CreateOrderRequest, DataService, Order } from '../core/data.service';
import { CountUpDirective } from '../ui/count-up.directive';
import { DatePickerComponent } from '../ui/date-picker.component';
import { IconComponent } from '../ui/icon.component';
import { Option, SelectComponent } from '../ui/select.component';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [FormsModule, IconComponent, SelectComponent, CountUpDirective, DatePickerComponent],
  template: `
      <div class="page stagger">
        <header class="page-head">
          <div><h1>Checkout</h1><p class="muted">Three quick steps to book your laundry.</p></div>
        </header>

        <ol class="stepper">
          @for (s of steps; track s; let i = $index) {
            <li [class.done]="step() > i + 1" [class.current]="step() === i + 1">
              <span class="dot">@if (step() > i + 1) { <app-icon name="check" [size]="14" /> } @else { {{ i + 1 }} }</span>
              <span class="slabel">{{ s }}</span>
            </li>
          }
        </ol>

        <div class="checkout">
          <section class="card step-card">
            @switch (step()) {
              @case (1) {
                <div class="card-header"><h3 class="card-title">Choose a service</h3><p class="card-desc">Pick what you need cleaned.</p></div>
                <div class="card-content form">
                  @if (data.servicesLoading()) { <p class="muted" role="status">Loading services…</p> }
                  @if (data.servicesError()) { <p class="field-error" role="alert">Could not load services from the database. Refresh and try again.</p> }
                  <div class="radio-grid">
                    @for (s of data.services(); track s.id) {
                      <button type="button" class="radio-card" [class.selected]="serviceId === s.id" (click)="serviceId = s.id">
                        <span class="rc-top"><b>{{ s.name }}</b><span class="radio" [class.on]="serviceId === s.id"></span></span>
                        <span class="muted small">{{ s.desc }}</span>
                        <span class="rc-price">RM {{ s.price.toFixed(2) }} <small>{{ s.unit }}</small></span>
                        <span class="muted small">Ready in {{ s.turnaround }}</span>
                      </button>
                    }
                  </div>
                  <div class="field">
                    <span class="label">Quantity ({{ service().unitLabel }})</span>
                    <div class="stepper-input">
                      <button type="button" class="btn btn-outline btn-icon" (click)="dec()" [disabled]="qty <= 1" aria-label="Decrease"><app-icon name="minus" /></button>
                      <input class="input qty" type="number" min="1" max="50" name="qty" [(ngModel)]="qty" (blur)="clamp()">
                      <button type="button" class="btn btn-outline btn-icon" (click)="inc()" [disabled]="qty >= 50" aria-label="Increase"><app-icon name="plus" /></button>
                    </div>
                  </div>
                  <div class="switch-row">
                    <div><div class="strong">Express handling</div><p class="muted small">Moved to the front of the queue. Adds 50% to the service price.</p></div>
                    <button type="button" class="switch" role="switch" [attr.aria-checked]="express" [class.on]="express" (click)="express = !express" aria-label="Express handling"><i></i></button>
                  </div>
                </div>
              }
              @case (2) {
                <div class="card-header"><h3 class="card-title">Pickup & delivery</h3><p class="card-desc">Tell us how and when to handle your laundry.</p></div>
                <div class="card-content form">
                  <div class="radio-grid two">
                    <button type="button" class="radio-card" [class.selected]="handover === 'self'" (click)="handover = 'self'">
                      <span class="rc-top"><span class="rc-title"><app-icon name="store" /> <b>I'll drop off & collect</b></span><span class="radio" [class.on]="handover === 'self'"></span></span>
                      <span class="muted small">Bring it to the shop yourself.</span><span class="rc-price">Free</span>
                    </button>
                    <button type="button" class="radio-card" [class.selected]="handover === 'delivery'" (click)="handover = 'delivery'">
                      <span class="rc-top"><span class="rc-title"><app-icon name="truck" /> <b>Pickup & delivery</b></span><span class="radio" [class.on]="handover === 'delivery'"></span></span>
                      <span class="muted small">We collect and return it to your door.</span><span class="rc-price">RM 6.00</span>
                    </button>
                  </div>
                  <div class="two-col">
                    <div class="field">
                      <label class="label" for="date">{{ handover === 'delivery' ? 'Pickup date' : 'Drop-off date' }}</label>
                      <app-date-picker id="date" name="date" [(ngModel)]="date" [min]="today" [invalid]="tried() && !date" />
                      @if (tried() && !date) { <p class="field-error">Choose a date.</p> }
                    </div>
                    <div class="field">
                      <span class="label">Time slot</span>
                      <ui-select name="slot" [options]="slotOpts" [(ngModel)]="slot" placeholder="Choose a time" [invalid]="tried() && !slot" />
                      @if (tried() && !slot) { <p class="field-error">Choose a time slot.</p> }
                    </div>
                  </div>
                  <div class="collapse" [class.open]="handover === 'delivery'"><div>
                    <div class="field inner">
                      <label class="label" for="addr">Address</label>
                      <textarea id="addr" class="textarea" rows="3" name="addr" [(ngModel)]="address" placeholder="No. 12, Jalan Bangi 3/2, Bandar Baru Bangi" [attr.aria-invalid]="tried() && handover === 'delivery' && !address.trim()"></textarea>
                      @if (tried() && handover === 'delivery' && !address.trim()) { <p class="field-error">Enter your pickup address.</p> }
                    </div>
                  </div></div>
                  <div class="field">
                    <label class="label" for="notes">Notes <span class="muted">(optional)</span></label>
                    <textarea id="notes" class="textarea" rows="2" name="notes" [(ngModel)]="notes" placeholder="Stains, delicate fabrics, special instructions"></textarea>
                  </div>
                </div>
              }
              @case (3) {
                <div class="card-header"><h3 class="card-title">Payment</h3><p class="card-desc">Choose how you'd like to pay.</p></div>
                <div class="card-content form">
                  <div class="radio-grid payment-grid">
                    @for (p of methods; track p.id) {
                      <button type="button" class="radio-card row payment-option" [class.selected]="payment === p.id" [attr.aria-pressed]="payment === p.id" (click)="payment = p.id">
                        <span class="payment-icon"><app-icon [name]="p.icon" [size]="19" /></span>
                        <span class="grow"><b>{{ p.label }}</b><span class="muted small block">{{ p.hint }}</span></span>
                        <span class="radio" [class.on]="payment === p.id"></span>
                      </button>
                    }
                  </div>
                  <div class="demo-payment-note" role="status">
                    <app-icon name="info" [size]="16" />
                    <span>{{ payment === 'cash' ? 'Demo checkout: this order will be marked for payment at the shop.' : 'Demo checkout: this payment is simulated as completed. No bank, wallet, or card details are collected.' }}</span>
                  </div>
                  <div class="field">
                    <label class="label" for="promo">Promo code</label>
                    <div class="promo">
                      <input id="promo" class="input" name="promo" [(ngModel)]="promo" placeholder="Try FRESH10" (keydown.enter)="$event.preventDefault(); applyPromo()">
                      <button type="button" class="btn btn-outline" (click)="applyPromo()">Apply</button>
                    </div>
                    @if (promoMsg()) { <p class="small" [class.ok]="promoOk" [class.field-error]="!promoOk">{{ promoMsg() }}</p> }
                  </div>
                </div>
              }
            }
            <div class="card-footer row-between">
              <button type="button" class="btn btn-outline" (click)="back()" [style.visibility]="step() === 1 ? 'hidden' : 'visible'"><app-icon name="arrow-left" /> Back</button>
              @if (step() < 3) {
                <button type="button" class="btn" (click)="next()">Continue <app-icon name="arrow-right" /></button>
              } @else {
                <button type="button" class="btn" (click)="place()" [disabled]="loading() || !!successOrder()">
                  @if (loading()) { <span class="spinner"></span> Placing order… } @else { Place order · RM {{ total().toFixed(2) }} }
                </button>
              }
            </div>
            @if (placementMessage()) { <p class="field-error" role="alert">{{ placementMessage() }}</p> }
          </section>

          <aside class="card summary">
            <div class="card-header"><h3 class="card-title">Order summary</h3></div>
            <div class="card-content rows">
              <div class="row-between"><span>{{ service().name }}</span><span>RM {{ base().toFixed(2) }}</span></div>
              <p class="muted small">{{ qty }} {{ service().unitLabel }} × RM {{ service().price.toFixed(2) }}</p>
              @if (express) { <div class="row-between line-in"><span>Express handling</span><span>RM {{ (base() * 0.5).toFixed(2) }}</span></div> }
              @if (handover === 'delivery') { <div class="row-between line-in"><span>Pickup & delivery</span><span>RM 6.00</span></div> }
              @if (discount() > 0) { <div class="row-between line-in ok"><span>Promo FRESH10</span><span>− RM {{ discount().toFixed(2) }}</span></div> }
              <div class="separator"></div>
              <div class="row-between total"><span>Total</span><span>RM <span [countUp]="total()" [decimals]="2"></span></span></div>
              <p class="muted small"><app-icon name="clock" [size]="14" /> Ready in about {{ service().turnaround }}{{ express ? ', faster with express' : '' }}.</p>
            </div>
          </aside>
        </div>
      </div>
      @if (successOrder(); as order) {
        <div class="checkout-success-backdrop">
          <section class="checkout-success-dialog" role="alertdialog" aria-modal="true" aria-labelledby="checkout-success-title" aria-describedby="checkout-success-description" tabindex="-1">
            <div class="checkout-success-mark" aria-hidden="true">
              <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="m14 27 8 8 16-18" /></svg>
            </div>
            <p class="checkout-success-eyebrow">ORDER CONFIRMED</p>
            <h2 id="checkout-success-title">Your order is placed</h2>
            <p id="checkout-success-description" class="muted">We’ve saved your laundry order. Taking you to its summary now.</p>
            <div class="checkout-success-reference">
              <span class="muted small">Order reference</span>
              <strong>{{ order.id }}</strong>
              <span class="muted">RM {{ order.total.toFixed(2) }}</span>
            </div>
            <div class="checkout-success-progress" aria-hidden="true"><span></span></div>
            <button type="button" class="btn checkout-success-action" (click)="openSuccessOrder()">View order now <app-icon name="arrow-right" /></button>
          </section>
        </div>
      }
  `,
  styles: [`
    :host .payment-grid { gap: .85rem; }
    :host .payment-option { position: relative; min-height: 6rem; padding: 1rem 1.1rem; overflow: hidden; border-radius: 14px; background: linear-gradient(135deg, var(--card), var(--background)); }
    :host .payment-option:hover { transform: translateY(-2px); border-color: color-mix(in oklab, var(--primary) 45%, var(--input)); box-shadow: var(--shadow-sm); }
    :host .payment-option.selected { border-color: var(--primary); background: linear-gradient(115deg, color-mix(in oklab, var(--primary) 8%, var(--card)), var(--card) 75%); box-shadow: 0 0 0 1px color-mix(in oklab, var(--primary) 80%, transparent), var(--shadow-sm); }
    :host .payment-icon { display: grid; place-items: center; width: 2.65rem; height: 2.65rem; flex: 0 0 auto; border-radius: 11px; color: var(--muted-foreground); background: var(--muted); transition: color .2s, background-color .2s, transform .2s; }
    :host .payment-option.selected .payment-icon { color: var(--primary); background: color-mix(in oklab, var(--primary) 15%, transparent); transform: scale(1.04); }
    :host .payment-option .grow { display: grid; gap: .25rem; }
    :host .payment-option .block { line-height: 1.4; }
    :host .payment-option .radio { margin-left: auto; width: 1.125rem; height: 1.125rem; }
    :host .demo-payment-note { display: flex; align-items: flex-start; gap: .65rem; padding: .8rem 1rem; border-radius: 12px; color: var(--muted-foreground); background: var(--muted); font-size: .875rem; line-height: 1.5; }
    :host .demo-payment-note app-icon { flex: 0 0 auto; color: var(--primary); }
    :host .checkout-success-backdrop { position: fixed; inset: 0; z-index: 1200; display: grid; place-items: center; padding: 1.25rem; background: rgb(12 14 20 / 52%); backdrop-filter: blur(7px); animation: success-fade-in .2s ease-out both; }
    :host .checkout-success-dialog { width: min(100%, 27rem); padding: 2rem; border: 1px solid var(--border); border-radius: 24px; color: var(--foreground); background: var(--card); box-shadow: 0 24px 80px rgb(0 0 0 / 24%); text-align: center; animation: success-pop-in .34s cubic-bezier(.2,.8,.2,1) both; }
    :host .checkout-success-mark { width: 4.25rem; height: 4.25rem; margin: 0 auto 1rem; display: grid; place-items: center; border-radius: 50%; color: #16a34a; background: color-mix(in oklab, #22c55e 13%, var(--card)); }
    :host .checkout-success-mark svg { width: 2.75rem; height: 2.75rem; fill: none; stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
    :host .checkout-success-mark circle { stroke-dasharray: 151; stroke-dashoffset: 151; animation: success-circle .5s .12s ease-out forwards; }
    :host .checkout-success-mark path { stroke-dasharray: 36; stroke-dashoffset: 36; animation: success-check .28s .48s ease-out forwards; }
    :host .checkout-success-eyebrow { margin: 0 0 .45rem; color: var(--primary); font-size: .72rem; font-weight: 750; letter-spacing: .13em; }
    :host .checkout-success-dialog h2 { margin: 0; font-size: 1.5rem; letter-spacing: -.035em; }
    :host .checkout-success-dialog > p.muted { margin: .55rem 0 1.25rem; line-height: 1.55; }
    :host .checkout-success-reference { display: grid; gap: .2rem; padding: .9rem 1rem; border: 1px solid var(--border); border-radius: 14px; background: var(--muted); }
    :host .checkout-success-reference strong { font-size: 1.05rem; }
    :host .checkout-success-progress { height: 3px; margin: 1.15rem 0 1rem; overflow: hidden; border-radius: 99px; background: var(--muted); }
    :host .checkout-success-progress span { display: block; width: 100%; height: 100%; transform: scaleX(0); transform-origin: left; border-radius: inherit; background: var(--primary); animation: success-progress 1.7s linear forwards; }
    :host .checkout-success-action { width: 100%; justify-content: center; }
    @keyframes success-fade-in { from { opacity: 0; } to { opacity: 1; } }
    @keyframes success-pop-in { from { opacity: 0; transform: translateY(12px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes success-circle { to { stroke-dashoffset: 0; } }
    @keyframes success-check { to { stroke-dashoffset: 0; } }
    @keyframes success-progress { to { transform: scaleX(1); } }
    @media (prefers-reduced-motion: reduce) { :host .payment-option, :host .payment-icon { transition: none; } }
    @media (prefers-reduced-motion: reduce) { :host .checkout-success-backdrop, :host .checkout-success-dialog, :host .checkout-success-mark circle, :host .checkout-success-mark path, :host .checkout-success-progress span { animation-duration: .01ms; animation-delay: 0ms; } }
    @media (max-width: 480px) { :host .checkout-success-dialog { padding: 1.5rem; border-radius: 20px; } }
  `],
})
export class CheckoutComponent implements OnDestroy {
  steps = ['Service', 'Pickup', 'Payment'];
  step = signal(1);
  tried = signal(false);
  loading = signal(false);
  successOrder = signal<Order | null>(null);
  placementMessage = signal('');
  promoMsg = signal('');
  promoOk = false;
  private auth = inject(AuthService);
  private redirectTimer?: ReturnType<typeof setTimeout>;

  serviceId = ''; qty = 5; express = false;
  handover: 'self' | 'delivery' = 'self';
  today = new Date().toISOString().slice(0, 10);
  date = ''; slot = ''; address = ''; notes = '';
  payment: CreateOrderRequest['paymentMethod'] = 'fpx'; promo = '';
  promoApplied = false;

  methods: { id: CreateOrderRequest['paymentMethod']; icon: string; label: string; hint: string }[] = [
    { id: 'fpx', icon: 'bank', label: 'Online banking (FPX)', hint: 'Pay with your Malaysian bank account.' },
    { id: 'card', icon: 'card', label: 'Credit or debit card', hint: 'Visa and Mastercard.' },
    { id: 'tng', icon: 'phone', label: "Touch 'n Go eWallet", hint: 'Approve the payment in your app.' },
    { id: 'cash', icon: 'cash', label: 'Pay at the shop', hint: 'Cash or card when you collect.' },
  ];
  slotOpts: Option[] = [];

  constructor(public data: DataService, private router: Router) {
    this.slotOpts = data.slots.map(s => ({ value: s, label: s }));
    effect(() => {
      const available = this.data.services();
      if (available.length && !available.some(service => service.id === this.serviceId)) {
        this.serviceId = available[0].id;
      }
    });
  }

  ngOnDestroy() {
    if (this.redirectTimer) clearTimeout(this.redirectTimer);
  }

  service() { return this.data.services().find(s => s.id === this.serviceId) ?? this.data.services()[0] ?? { id: '', name: 'Service catalog unavailable', desc: '', unit: 'per unit', unitLabel: 'units', price: 0, turnaround: 'Not specified' }; }
  base() { return this.service().price * (this.qty || 0); }
  discount() { return this.promoApplied ? (this.base() * (this.express ? 1.5 : 1)) * 0.1 : 0; }
  total() { return this.base() * (this.express ? 1.5 : 1) + (this.handover === 'delivery' ? 6 : 0) - this.discount(); }
  inc() { this.qty = Math.min(50, (this.qty || 0) + 1); }
  dec() { this.qty = Math.max(1, (this.qty || 1) - 1); }
  clamp() { this.qty = Math.min(50, Math.max(1, Math.round(this.qty || 1))); }

  applyPromo() {
    this.promoApplied = this.promo.trim().toUpperCase() === 'FRESH10';
    this.promoOk = this.promoApplied;
    this.promoMsg.set(this.promoApplied ? 'FRESH10 applied: 10% off your laundry.' : 'That code is not valid.');
  }
  next() {
    if (this.step() === 2) {
      this.tried.set(true);
      if (!this.date || !this.slot || (this.handover === 'delivery' && !this.address.trim())) return;
    }
    this.tried.set(false);
    this.step.update(s => s + 1);
  }
  back() { this.step.update(s => Math.max(1, s - 1)); }
  place() {
    this.tried.set(true);
    if (!this.data.services().length) {
      this.placementMessage.set('There are no active services available. Refresh the service list and try again.');
      return;
    }
    const user = this.auth.user();
    if (!user || user.role !== 'customer') {
      this.placementMessage.set('Sign in with a customer account before placing an order.');
      return;
    }
    if (!this.date || !this.slot || (this.handover === 'delivery' && !this.address.trim())) {
      this.step.set(2);
      return;
    }
    if (this.loading()) return;

    const request: CreateOrderRequest = {
      customerEmail: user.email,
      serviceId: this.serviceId,
      quantity: this.qty,
      express: this.express,
      handoverMethod: this.handover === 'delivery' ? 'DELIVERY' : 'SHOP',
      date: this.date,
      slot: this.slot,
      address: this.handover === 'delivery' ? this.address.trim() : null,
      promoCode: this.promoApplied ? this.promo.trim().toUpperCase() : null,
      paymentMethod: this.payment,
      notes: this.notes.trim() || null,
    };
    this.loading.set(true);
    this.placementMessage.set('');
    this.data.createOrder(request).subscribe({
      next: order => {
        this.loading.set(false);
        this.successOrder.set(order);
        this.redirectTimer = setTimeout(() => this.openSuccessOrder(), 1800);
      },
      error: error => {
        this.loading.set(false);
        this.placementMessage.set(error?.error?.message ?? 'We could not place your order. Check your connection and try again.');
      },
    });
  }

  openSuccessOrder() {
    const order = this.successOrder();
    if (!order) return;
    if (this.redirectTimer) clearTimeout(this.redirectTimer);
    void this.router.navigateByUrl(`/orders/${encodeURIComponent(order.id)}`, { state: { justPlaced: true } });
  }
}
