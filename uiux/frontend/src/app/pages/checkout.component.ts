import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { DataService } from '../core/data.service';
import { CountUpDirective } from '../ui/count-up.directive';
import { IconComponent } from '../ui/icon.component';
import { Option, SelectComponent } from '../ui/select.component';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, SelectComponent, CountUpDirective],
  template: `
    @if (placed()) {
      <div class="page success">
        <svg class="check-draw" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M14 27l8 8 16-17" /></svg>
        <h1>Order {{ placed() }} placed</h1>
        <p class="muted">We'll {{ handover === 'delivery' ? 'collect your laundry on ' + date + ' between ' + slot : 'see you on ' + date + ' at the shop' }}.</p>
        <div class="card receipt">
          <div class="row-between"><span class="muted">Service</span><span>{{ service().name }} × {{ qty }} {{ service().unitLabel }}</span></div>
          <div class="row-between"><span class="muted">Payment</span><span>{{ payLabel() }}</span></div>
          <div class="row-between strong"><span>Total</span><span>RM {{ total().toFixed(2) }}</span></div>
        </div>
        <div class="row-gap center-row">
          <a class="btn" routerLink="/dashboard">Track this order</a>
          <button class="btn btn-outline" (click)="reset()">Place another</button>
        </div>
      </div>
    } @else {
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
                  <div class="radio-grid">
                    @for (s of data.services; track s.id) {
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
                      <input id="date" class="input" type="date" name="date" [(ngModel)]="date" [min]="today" [attr.aria-invalid]="tried() && !date">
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
                  <div class="radio-list">
                    @for (p of methods; track p.id) {
                      <button type="button" class="radio-card row" [class.selected]="payment === p.id" (click)="payment = p.id">
                        <app-icon [name]="p.icon" [size]="18" />
                        <span class="grow"><b>{{ p.label }}</b><span class="muted small block">{{ p.hint }}</span></span>
                        <span class="radio" [class.on]="payment === p.id"></span>
                      </button>
                    }
                  </div>
                  <div class="collapse" [class.open]="payment === 'card'"><div>
                    <div class="form inner">
                      <div class="field"><label class="label" for="cn">Card number</label>
                        <input id="cn" class="input mono" name="cn" [(ngModel)]="cardNo" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456"></div>
                      <div class="two-col">
                        <div class="field"><label class="label" for="ex">Expiry</label><input id="ex" class="input mono" name="ex" [(ngModel)]="expiry" autocomplete="cc-exp" placeholder="MM / YY"></div>
                        <div class="field"><label class="label" for="cv">CVC</label><input id="cv" class="input mono" name="cv" [(ngModel)]="cvc" autocomplete="cc-csc" placeholder="123"></div>
                      </div>
                    </div>
                  </div></div>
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
                <button type="button" class="btn" (click)="place()" [disabled]="loading()">
                  @if (loading()) { <span class="spinner"></span> Placing order… } @else { Place order · RM {{ total().toFixed(2) }} }
                </button>
              }
            </div>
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
    }
  `,
})
export class CheckoutComponent {
  steps = ['Service', 'Pickup', 'Payment'];
  step = signal(1);
  tried = signal(false);
  loading = signal(false);
  placed = signal('');
  promoMsg = signal('');
  promoOk = false;

  serviceId = 'fold'; qty = 5; express = false;
  handover: 'self' | 'delivery' = 'self';
  today = new Date().toISOString().slice(0, 10);
  date = ''; slot = ''; address = ''; notes = '';
  payment = 'fpx'; cardNo = ''; expiry = ''; cvc = ''; promo = '';
  promoApplied = false;

  methods = [
    { id: 'fpx', icon: 'bank', label: 'Online banking (FPX)', hint: 'Pay with your Malaysian bank account.' },
    { id: 'card', icon: 'card', label: 'Credit or debit card', hint: 'Visa and Mastercard.' },
    { id: 'tng', icon: 'phone', label: "Touch 'n Go eWallet", hint: 'Approve the payment in your app.' },
    { id: 'cash', icon: 'cash', label: 'Pay at the shop', hint: 'Cash or card when you collect.' },
  ];
  slotOpts: Option[] = [];

  constructor(public data: DataService, private auth: AuthService, private router: Router) {
    this.slotOpts = data.slots.map(s => ({ value: s, label: s }));
  }

  service() { return this.data.services.find(s => s.id === this.serviceId)!; }
  base() { return this.service().price * (this.qty || 0); }
  discount() { return this.promoApplied ? (this.base() * (this.express ? 1.5 : 1)) * 0.1 : 0; }
  total() { return this.base() * (this.express ? 1.5 : 1) + (this.handover === 'delivery' ? 6 : 0) - this.discount(); }
  payLabel() { return this.methods.find(m => m.id === this.payment)?.label ?? ''; }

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
    this.loading.set(true);
    setTimeout(() => {
      const id = this.data.addOrder({
        customer: this.auth.user()?.name ?? 'Customer', service: this.service().name, items: this.qty,
        due: this.date, total: this.total(), express: this.express });
      this.loading.set(false);
      this.placed.set(id);
    }, 900);
  }
  reset() {
    this.placed.set(''); this.step.set(1); this.tried.set(false); this.qty = 5; this.express = false;
    this.date = ''; this.slot = ''; this.address = ''; this.notes = ''; this.promo = ''; this.promoApplied = false; this.promoMsg.set('');
  }
}
