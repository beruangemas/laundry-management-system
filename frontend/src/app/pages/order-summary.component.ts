/**
 * ORDER SUMMARY — the page a customer sees after placing a new order
 * (also used later at /orders/:id). Single file, self-contained.
 * ---------------------------------------------------------------------------
 * REPLACES order-record.component.ts from the previous round (do not keep both).
 * Angular 17+ standalone component. No other project files are required:
 *   - icons are inlined, all CSS is scoped inside this file (Shadow DOM)
 *   - it only READS your existing CSS variables (with fallbacks), so theme and
 *     dark mode match automatically:
 *       --foreground --muted-foreground --card --border --muted --primary
 *       --success --warning --info --pill-bg --pill-fg
 *
 * WHAT CHANGED vs the previous design (tweaks)
 *   - Data now mirrors the checkout exactly: service, qty x unit price,
 *     express (+50%), pickup & delivery fee, promo code, drop-off date + time
 *     slot, address, notes, and the 4 payment methods (FPX, card, Touch 'n Go,
 *     pay at the shop). Bank-transfer instructions were removed.
 *   - New "Order placed" confirmation banner (set [justPlaced]="true" right
 *     after checkout).
 *   - Hero shows "Ready around <date, time>" computed from drop-off slot +
 *     turnaroundHours (the "Ready in about 36 hours" line from checkout).
 *   - "Before you come in" next-steps list while the order is still "received".
 *   - Payment tile adapts to the chosen method and has a Pay now button.
 *
 * HOW TO USE (for the implementing agent)
 * 1. Copy this file to src/app/pages/order-summary.component.ts
 * 2. In the /orders/:id page (and/or the route you navigate to after "Place
 *    order"), replace the page markup with:
 *
 *      <app-order-summary
 *        [order]="summary"
 *        [role]="auth.user()?.role ?? 'customer'"
 *        [justPlaced]="fromCheckout"
 *        shopWhatsApp="60123456789"
 *        (back)="router.navigateByUrl('/dashboard')"
 *        (payNow)="onPayNow($event)"
 *        (cancel)="onCancel($event)"
 *        (advance)="onAdvance($event)" />
 *
 * 3. Map checkout state / API order to `OrderSummary`:
 *      service      <- selected service name        unit      <- 'kg' | 'pieces'
 *      quantity     <- qty                          unitPrice <- service.price
 *      express      <- express toggle (adds 50% of base automatically)
 *      deliveryFee  <- handover === 'delivery' ? 6 : 0
 *      promo        <- promoApplied ? { code: 'FRESH10', amount: <discount RM> } : undefined
 *      date / slot / address / notes <- same fields as checkout step 2
 *      payment.method <- 'fpx' | 'card' | 'tng' | 'shop'
 *      turnaroundHours <- the "Ready in about N hours" value
 *      total        <- the final total (the same number shown on checkout)
 *    NEVER pass a full card number / CVC here; at most `payment.cardLast4`.
 * 4. Events carry the order id. `payNow` = customer pressed a Pay button.
 *    `cancel` is shown only while stage === 'received' and unpaid.
 *    `advance` is an admin-only button.
 * 5. Receipt opens a self-contained, print-ready document with the order data.
 * 6. Replace the WhatsApp number with the shop's real number.
 *
 * Use it only inside the existing app shell (pill nav + rounded "stage").
 */
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewEncapsulation, signal } from '@angular/core';

/* ----------------------------- Data contract ----------------------------- */

export type OrderStage = 'received' | 'washing' | 'drying' | 'ironing' | 'ready' | 'collected';
export type PaymentStatus = 'unpaid' | 'pending' | 'paid';
export type PayMethod = 'fpx' | 'card' | 'tng' | 'shop';

export interface OrderSummary {
  id: string;                           // e.g. "DEMO-2602"
  createdAt: string;                    // ISO date-time
  stage: OrderStage;
  service: string;                      // "Wash and Iron"
  quantity: number;                     // 5
  unit: string;                         // "kg" | "pieces"
  unitPrice: number;                    // 9.00
  express: boolean;                     // +50% of base
  deliveryFee: number;                  // 0 for drop-off, 6 for pickup & delivery
  promo?: { code: string; amount: number }; // amount = discount in RM (positive)
  total: number;                        // final total in RM
  turnaroundHours: number;              // 36
  handover: 'self' | 'delivery';
  date: string;                         // YYYY-MM-DD (drop-off or pickup date)
  slot: string;                         // "11:00 – 13:00"
  address?: string;                     // when handover === 'delivery'
  notes?: string;
  payment: { method: PayMethod; status: PaymentStatus; paidAt?: string; cardLast4?: string };
  customer: { name: string; phone?: string; email?: string };
  /** Activity log. Use stage keys ("received", "washing"...) so the stepper can
   *  show when each step happened; other keys ("placed", "paid") are fine. */
  history: { key: string; label: string; at: string; note?: string }[];
}

/* -------------------------------- Constants ------------------------------- */

const STEPS: { key: OrderStage; label: string }[] = [
  { key: 'received', label: 'Received' },
  { key: 'washing', label: 'Washing' },
  { key: 'drying', label: 'Drying' },
  { key: 'ironing', label: 'Ironing' },
  { key: 'ready', label: 'Ready' },
  { key: 'collected', label: 'Collected' },
];

const METHODS: Record<PayMethod, { label: string; icon: string; hint: string; action: string }> = {
  fpx: { label: 'Online banking (FPX)', icon: 'bank', hint: 'You will be sent to your bank to approve the payment.', action: 'Pay with online banking' },
  card: { label: 'Credit or debit card', icon: 'card', hint: 'Visa and Mastercard are accepted.', action: 'Pay by card' },
  tng: { label: "Touch 'n Go eWallet", icon: 'phone', hint: "Approve the payment in your Touch 'n Go app.", action: "Pay with Touch 'n Go" },
  shop: { label: 'Pay at the shop', icon: 'cash', hint: 'Pay in cash or by card when you collect your laundry.', action: '' },
};

/* ---------------------------- Tiny inline icon set ------------------------- */

type El = (string | number)[];
const ICONS: Record<string, El[]> = {
  'arrow-left': [['p', 'M19 12H5'], ['p', 'm12 19-7-7 7-7']],
  'arrow-right': [['p', 'M5 12h14'], ['p', 'm12 5 7 7-7 7']],
  link: [['p', 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71'], ['p', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71']],
  printer: [['p', 'M6 9V2h12v7'], ['p', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2'], ['r', 6, 14, 12, 8, 0]],
  shirt: [['p', 'M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z']],
  check: [['p', 'M20 6 9 17l-5-5']],
  x: [['p', 'M18 6 6 18'], ['p', 'm6 6 12 12']],
  clock: [['c', 12, 12, 10], ['p', 'M12 6v6l4 2']],
  card: [['r', 2, 5, 20, 14, 2], ['p', 'M2 10h20']],
  bank: [['p', 'M3 22h18'], ['p', 'M6 18v-7'], ['p', 'M10 18v-7'], ['p', 'M14 18v-7'], ['p', 'M18 18v-7'], ['p', 'M12 2 20 7H4z']],
  cash: [['r', 2, 6, 20, 12, 2], ['c', 12, 12, 2], ['p', 'M6 12h.01'], ['p', 'M18 12h.01']],
  truck: [['p', 'M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2'], ['p', 'M15 18H9'], ['p', 'M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14'], ['c', 17, 18, 2], ['c', 7, 18, 2]],
  store: [['p', 'M3 9h18l-1.5-5h-15z'], ['p', 'M5 9v11h14V9'], ['p', 'M10 20v-6h4v6']],
  pin: [['p', 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z'], ['c', 12, 10, 3]],
  phone: [['r', 5, 2, 14, 20, 2], ['p', 'M12 18h.01']],
  call: [['p', 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z']],
  mail: [['r', 2, 4, 20, 16, 2], ['p', 'm22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7']],
  message: [['p', 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z']],
  note: [['p', 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z'], ['p', 'M14 2v4a2 2 0 0 0 2 2h4'], ['p', 'M16 13H8'], ['p', 'M16 17H8']],
};

@Component({
  selector: 'os-icon',
  standalone: true,
  host: { style: 'display:inline-flex;flex-shrink:0' },
  template: `<svg [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    @for (e of els(); track $index) {
      @switch (e[0]) {
        @case ('p') { <path [attr.d]="e[1]" /> }
        @case ('c') { <circle [attr.cx]="e[1]" [attr.cy]="e[2]" [attr.r]="e[3]" /> }
        @case ('r') { <rect [attr.x]="e[1]" [attr.y]="e[2]" [attr.width]="e[3]" [attr.height]="e[4]" [attr.rx]="e[5]" /> }
      }
    }
  </svg>`,
})
export class OsIconComponent {
  @Input() name = '';
  @Input() size = 16;
  els(): El[] { return ICONS[this.name] ?? []; }
}

/* -------------------------------- Component -------------------------------- */

@Component({
  selector: 'app-order-summary',
  standalone: true,
  imports: [OsIconComponent],
  encapsulation: ViewEncapsulation.ShadowDom, // isolates styles; theme CSS variables still pass through
  template: `
    <div class="or">
      <!-- Action bar -->
      <div class="or-bar">
        <button type="button" class="b ghost" (click)="back.emit()"><os-icon name="arrow-left" /> Back to dashboard</button>
        <div class="or-actions">
          <button type="button" class="b outline" (click)="share()">
            <os-icon [name]="copied() === 'link' ? 'check' : 'link'" /> {{ copied() === 'link' ? 'Link copied' : 'Copy link' }}
          </button>
          <button type="button" class="b outline" (click)="printReceipt()"><os-icon name="printer" /> Receipt</button>
          @if (role === 'customer' && canCancel()) {
            <button type="button" class="b danger" (click)="cancel.emit(order.id)"><os-icon name="x" /> Cancel order</button>
          }
          @if (role === 'admin' && canAdvance()) {
            <button type="button" class="b dark" (click)="advance.emit(order.id)">Move to {{ nextLabel() }} <os-icon name="arrow-right" /></button>
          }
        </div>
      </div>

      <div class="grid">
        <!-- Confirmation banner (after checkout) -->
        @if (justPlaced && banner()) {
          <section class="banner s24" style="--i:0" role="status">
            <svg class="tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M14 27l8 8 16-17" /></svg>
            <div class="banner-text">
              <h2>Order placed. Thank you, {{ firstName() }}!</h2>
              <p>{{ placedLine() }}</p>
            </div>
            <button type="button" class="b icon" (click)="banner.set(false)" aria-label="Dismiss"><os-icon name="x" [size]="14" /></button>
          </section>
        }

        <!-- Hero -->
        <section class="tile hero s24" style="--i:1">
          <div class="hero-main">
            <span class="hero-ic"><os-icon name="shirt" [size]="22" /></span>
            <div>
              <span class="kicker">ORDER SUMMARY</span>
              <h1>{{ order.id }}</h1>
              <p class="mute">Placed {{ fmt(order.createdAt) }} · {{ order.service }}</p>
            </div>
          </div>
          <div class="hero-side">
            <span class="status" [attr.data-s]="visibleStage()"><i></i>{{ stageLabel() }}</span>
            <span class="due"><os-icon name="clock" [size]="14" /> {{ readyText() }}</span>
          </div>
          <div class="facts">
            <span><b>{{ order.quantity }}</b> {{ order.unit }}</span>
            <span><b>{{ rm(order.total) }}</b> total</span>
            <span><os-icon [name]="order.handover === 'delivery' ? 'truck' : 'store'" [size]="14" /> {{ order.handover === 'delivery' ? 'Pickup & delivery' : "I'll drop off & collect" }}</span>
            <span><os-icon [name]="method().icon" [size]="14" /> {{ method().label }}</span>
            @if (order.express) { <span class="exp">Express</span> }
          </div>
        </section>

        <!-- Progress -->
        <section class="tile s16" style="--i:2">
          <div class="row">
            <div><h2>Order progress</h2><p class="mute">Follow your laundry through each step.</p></div>
            <span class="pill">Step {{ idx() + 1 }} of {{ steps.length }}</span>
          </div>
          <ol class="steps" [style.--progress]="progressPercent()">
            @for (s of steps; track s.key; let i = $index) {
              <li class="step" [class.done]="i < idx()" [class.current]="i === idx()" [style.--d]="i * 120 + 'ms'">
                <span class="dot">@if (i < idx()) { <os-icon name="check" [size]="14" /> } @else { {{ i + 1 }} }</span>
                <span class="step-text">
                  <b>{{ s.label }}</b>
                  <small>{{ stepTime(s.key) ? fmt(stepTime(s.key)!) : (i > idx() ? 'Upcoming' : '—') }}</small>
                </span>
              </li>
            }
          </ol>
          <div class="now">
            <span class="now-ic"><os-icon name="clock" [size]="16" /></span>
            <div>
              <b>Right now: {{ stageLabel() }}</b>
              <p class="mute">{{ stageDesc() }}</p>
            </div>
            @if (canAdvance()) { <span class="next">Next: {{ nextLabel() }}</span> }
          </div>
          @if (order.stage === 'received') {
            <div class="todo">
              <b>Before {{ order.handover === 'delivery' ? 'we pick up' : 'you come in' }}</b>
              <ol>
                @for (t of nextSteps(); track t) { <li>{{ t }}</li> }
              </ol>
            </div>
          }
        </section>

        <!-- Handover -->
        <section class="tile s8" style="--i:3">
          <div class="head"><span class="ic"><os-icon [name]="order.handover === 'delivery' ? 'truck' : 'store'" [size]="16" /></span>
            <h2>{{ order.handover === 'delivery' ? 'Pickup & delivery' : 'Drop-off at the shop' }}</h2></div>
          <dl class="kv">
            <div><dt>{{ order.handover === 'delivery' ? 'Pickup date' : 'Drop-off date' }}</dt><dd>{{ fmtDate(order.date) }}</dd></div>
            <div><dt>Time slot</dt><dd>{{ order.slot }}</dd></div>
            @if (order.handover === 'delivery' && order.address) { <div><dt>Address</dt><dd>{{ order.address }}</dd></div> }
          </dl>
          <div class="row-gap">
            @if (order.handover === 'delivery' && order.address) {
              <a class="b outline sm" [href]="mapsUrl()" target="_blank" rel="noopener"><os-icon name="pin" [size]="14" /> Open map</a>
            }
            <a class="b outline sm" [href]="waUrl()" target="_blank" rel="noopener"><os-icon name="message" [size]="14" /> Message shop</a>
          </div>
        </section>

        <div class="col s14">
          <!-- Items & pricing (mirrors checkout "Order summary") -->
          <section class="tile" style="--i:4">
            <div class="head"><span class="ic"><os-icon name="shirt" [size]="16" /></span><h2>Items &amp; pricing</h2></div>
            <div class="lines">
              <div class="line"><span><b>{{ order.service }}</b><small class="mute">{{ order.quantity }} {{ order.unit }} × {{ rm(order.unitPrice) }}</small></span><b class="amt">{{ rm(base()) }}</b></div>
              @if (order.express) { <div class="line"><span>Express handling <small class="mute">(+50%)</small></span><b class="amt">{{ rm(base() * 0.5) }}</b></div> }
              @if (order.deliveryFee > 0) { <div class="line"><span>Pickup &amp; delivery</span><b class="amt">{{ rm(order.deliveryFee) }}</b></div> }
              @else { <div class="line"><span>Drop-off at the shop</span><b class="amt free">Free</b></div> }
              @if (order.promo; as p) { <div class="line"><span>Promo <span class="code">{{ p.code }}</span></span><b class="amt neg">− {{ rm(p.amount) }}</b></div> }
              <div class="line total"><span>Total</span><b class="amt">{{ rm(order.total) }}</b></div>
            </div>
            <p class="eta"><os-icon name="clock" [size]="14" /> Ready in about {{ order.turnaroundHours }} hours.</p>
          </section>

          <!-- Activity -->
          <section class="tile" style="--i:5">
            <div class="head"><span class="ic"><os-icon name="clock" [size]="16" /></span><h2>Activity</h2></div>
            <ul class="tl">
              @for (h of timeline(); track h.key + h.at; let i = $index) {
                <li [style.--d]="i * 90 + 'ms'">
                  <span class="tl-dot"></span>
                  <div><b>{{ h.label }}</b>@if (h.note) { <p class="mute small">{{ h.note }}</p> }</div>
                  <time class="mute small">{{ fmt(h.at) }}</time>
                </li>
              }
            </ul>
          </section>
        </div>

        <div class="col s10">
          <!-- Payment -->
          <section class="tile" style="--i:6">
            <div class="row">
              <div class="head"><span class="ic"><os-icon [name]="method().icon" [size]="16" /></span><h2>Payment</h2></div>
              <span class="pay" [attr.data-p]="order.payment.status">{{ payLabel() }}</span>
            </div>
            <dl class="kv">
              <div><dt>Method</dt><dd>{{ method().label }}{{ order.payment.cardLast4 ? ' · ending ' + order.payment.cardLast4 : '' }}</dd></div>
              <div><dt>Amount {{ order.payment.status === 'paid' ? 'paid' : 'due' }}</dt><dd>{{ rm(order.total) }}</dd></div>
              @if (order.payment.status === 'paid' && order.payment.paidAt) { <div><dt>Paid on</dt><dd>{{ fmt(order.payment.paidAt) }}</dd></div> }
            </dl>

            @if (order.payment.status === 'paid') {
              <div class="info ok"><os-icon name="check" [size]="16" /><p>Payment received. Nothing more to pay.</p></div>
            } @else {
              <div class="info"><os-icon [name]="method().icon" [size]="16" /><p>{{ role === 'admin' ? 'No completed payment is recorded for this order yet.' : method().hint }}</p></div>
              @if (role === 'customer' && order.payment.method !== 'shop') {
                <button type="button" class="b primary wide" (click)="payNow.emit(order.id)">{{ method().action }} · {{ rm(order.total) }}</button>
              }
            }
          </section>

          <!-- Customer -->
          <section class="tile" style="--i:7">
            <div class="head"><span class="ic"><os-icon name="shirt" [size]="16" /></span><h2>{{ role === 'admin' ? 'Customer' : 'Your details' }}</h2></div>
            <div class="who">
              <span class="av">{{ initials() }}</span>
              <div><b>{{ order.customer.name }}</b>
                @if (order.customer.phone) { <a class="lnk" [href]="'tel:' + order.customer.phone"><os-icon name="call" [size]="13" /> {{ order.customer.phone }}</a> }
                @if (order.customer.email) { <a class="lnk" [href]="'mailto:' + order.customer.email"><os-icon name="mail" [size]="13" /> {{ order.customer.email }}</a> }
              </div>
            </div>
            <div class="notes"><os-icon name="note" [size]="14" /><p>{{ order.notes ? order.notes : 'No special instructions.' }}</p></div>
          </section>
        </div>

        <!-- Total bar -->
        <section class="total-bar s24" style="--i:8">
          <div><b>Order total</b><p>Final amount for this order</p></div>
          <div class="total-right">
            <span class="pay on-dark" [attr.data-p]="order.payment.status">{{ payLabel() }}</span>
            <span class="total-amt">{{ rm(shownTotal()) }}</span>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block;
      --fg: var(--foreground, #09090b); --mute: var(--muted-foreground, #71717a); --o-card: var(--card, #fff);
      --line: var(--border, #e6e6e9); --soft: var(--muted, #f4f4f5); --acc: var(--primary, #ee4f2a);
      --ok: var(--success, #16a34a); --warn: var(--warning, #d97706); --o-info: var(--info, #3b82f6);
      --dk: var(--pill-bg, #0f0f12); --dkfg: var(--pill-fg, #fff); --ease: cubic-bezier(.16, 1, .3, 1); }
    *, *::before, *::after { box-sizing: border-box; }
    .or { color: var(--fg); font-family: inherit; }
    .mute { color: var(--mute); } .small { font-size: .8125rem; } .mono { font-family: 'Geist Mono', ui-monospace, monospace; }
    h1, h2, p, dl, dd, ul, ol { margin: 0; } h1 { font-size: 2.25rem; line-height: 1.05; font-weight: 700; letter-spacing: -.035em; }
    h2 { font-size: 1rem; font-weight: 600; letter-spacing: -.01em; }

    /* buttons */
    .b { display: inline-flex; align-items: center; justify-content: center; gap: .5rem; height: 2.4rem; padding: 0 1.1rem; border-radius: 999px; border: 1px solid transparent;
      font: 500 .875rem 'Geist', system-ui, sans-serif; color: var(--fg); background: transparent; cursor: pointer; text-decoration: none; white-space: nowrap;
      transition: background-color .2s, transform .12s, box-shadow .2s, color .2s; }
    .b:active { transform: scale(.97); } .b:focus-visible { outline: none; box-shadow: 0 0 0 3px color-mix(in oklab, var(--acc) 45%, transparent); }
    .b.outline { background: var(--o-card); border-color: var(--line); } .b.outline:hover, .b.ghost:hover { background: var(--soft); }
    .b.ghost { border-color: var(--line); background: var(--o-card); }
    .b.danger { background: var(--o-card); border-color: color-mix(in oklab, #dc2626 35%, var(--line)); color: #dc2626; } .b.danger:hover { background: color-mix(in oklab, #dc2626 8%, transparent); }
    .b.dark { background: var(--dk); color: var(--dkfg); } .b.dark:hover { opacity: .88; }
    .b.primary { background: var(--acc); color: #fff; box-shadow: 0 8px 20px -10px var(--acc); } .b.primary:hover { filter: brightness(1.06); }
    .b.sm { height: 2.05rem; padding: 0 .85rem; font-size: .8125rem; } .b.wide { width: 100%; margin-top: .9rem; }
    .b.icon { width: 1.9rem; height: 1.9rem; padding: 0; border-radius: 50%; border-color: var(--line); background: var(--o-card); }

    .or-bar { display: flex; justify-content: space-between; align-items: center; gap: .75rem; flex-wrap: wrap; margin-bottom: 1rem; animation: up .45s var(--ease) both; }
    .or-actions { display: flex; gap: .5rem; flex-wrap: wrap; }

    /* grid + tiles */
    .grid { display: grid; grid-template-columns: repeat(24, minmax(0, 1fr)); gap: 14px; }
    .s24 { grid-column: span 24; } .s16 { grid-column: span 16; } .s14 { grid-column: span 14; } .s10 { grid-column: span 10; } .s8 { grid-column: span 8; }
    .col { display: grid; gap: 14px; align-content: start; min-width: 0; }
    .tile { background: var(--o-card); border: 1px solid var(--line); border-radius: 20px; padding: 1.2rem 1.35rem; min-width: 0;
      animation: up .55s var(--ease) both; animation-delay: calc(var(--i, 0) * 70ms + 60ms); }
    .row { display: flex; align-items: flex-start; justify-content: space-between; gap: .75rem; }
    .row + .kv { margin-top: 1rem; }
    .row-gap { display: flex; gap: .5rem; flex-wrap: wrap; margin-top: 1rem; }
    .head { display: flex; align-items: center; gap: .6rem; margin-bottom: 1rem; } .row .head { margin-bottom: 0; }
    .ic { display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: 10px; background: color-mix(in oklab, var(--acc) 12%, transparent); color: var(--acc); flex-shrink: 0; }
    .pill { padding: .25rem .7rem; border-radius: 999px; background: var(--soft); font-size: .75rem; font-weight: 500; white-space: nowrap; }

    /* confirmation banner */
    .banner { display: flex; align-items: center; gap: 1rem; padding: 1.1rem 1.35rem; border-radius: 20px; border: 1px solid color-mix(in oklab, var(--ok) 30%, var(--line));
      background: radial-gradient(70% 160% at 0% 0%, color-mix(in oklab, var(--ok) 14%, transparent), transparent 70%), var(--o-card);
      animation: up .55s var(--ease) both; }
    .banner-text { flex: 1; min-width: 0; } .banner-text p { color: var(--mute); margin-top: .15rem; font-size: .875rem; }
    .tick { width: 3rem; height: 3rem; flex-shrink: 0; fill: none; stroke: var(--ok); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
    .tick circle { stroke-dasharray: 151; stroke-dashoffset: 151; animation: draw .6s var(--ease) .15s forwards; }
    .tick path { stroke-dasharray: 40; stroke-dashoffset: 40; animation: draw .4s var(--ease) .6s forwards; }

    /* hero */
    .hero { position: relative; overflow: hidden; display: grid; grid-template-columns: 1fr auto; gap: 1rem 1.5rem; align-items: center;
      background: radial-gradient(60% 140% at 100% 0%, color-mix(in oklab, var(--acc) 14%, transparent), transparent 70%), var(--o-card); }
    .hero-main { display: flex; align-items: center; gap: 1rem; min-width: 0; }
    .hero-ic { display: grid; place-items: center; width: 3.4rem; height: 3.4rem; border-radius: 16px; background: color-mix(in oklab, var(--acc) 13%, transparent); color: var(--acc); flex-shrink: 0; animation: pop .6s var(--ease) .2s both; }
    .kicker { font-size: .7rem; font-weight: 700; letter-spacing: .14em; color: var(--acc); }
    .hero-side { display: grid; justify-items: end; gap: .5rem; }
    .facts { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: .5rem; padding-top: .9rem; border-top: 1px dashed var(--line); }
    .facts span { display: inline-flex; align-items: center; gap: .4rem; padding: .3rem .7rem; border-radius: 999px; background: var(--soft); font-size: .8125rem; color: var(--mute); } .facts b { color: var(--fg); }
    .facts .exp { background: color-mix(in oklab, var(--warn) 15%, transparent); color: var(--warn); font-weight: 600; }
    .status { display: inline-flex; align-items: center; gap: .5rem; padding: .45rem 1rem; border-radius: 999px; font-weight: 600; font-size: .9rem;
      color: var(--acc); background: color-mix(in oklab, var(--acc) 12%, transparent); }
    .status i { width: .5rem; height: .5rem; border-radius: 50%; background: currentColor; animation: blink 1.8s ease-in-out infinite; }
    .status[data-s="washing"], .status[data-s="drying"] { color: var(--o-info); background: color-mix(in oklab, var(--o-info) 12%, transparent); }
    .status[data-s="ironing"] { color: var(--warn); background: color-mix(in oklab, var(--warn) 14%, transparent); }
    .status[data-s="ready"], .status[data-s="collected"] { color: var(--ok); background: color-mix(in oklab, var(--ok) 13%, transparent); }
    .due { display: inline-flex; align-items: center; gap: .4rem; font-size: .8125rem; color: var(--mute); }

    /* stepper: horizontal on desktop, vertical on phones */
    .steps { list-style: none; padding: 0; margin: 1.4rem 0 1.1rem; display: grid; grid-template-columns: repeat(6, 1fr); }
    .step { position: relative; display: grid; justify-items: center; gap: .55rem; text-align: center; color: var(--mute); }
    .step::before, .step::after { content: ""; position: absolute; top: 15px; left: calc(50% + 20px); width: calc(100% - 40px); height: 2px; border-radius: 2px; }
    .step::after { background: var(--line); } .step:last-child::before, .step:last-child::after { display: none; }
    .step::before { z-index: 1; background: var(--acc); transform: scaleX(0); transform-origin: left; }
    .step.done::before { animation: fill-x .6s var(--ease) both; animation-delay: calc(var(--d) + 300ms); }
    .dot { position: relative; z-index: 2; display: grid; place-items: center; width: 2rem; height: 2rem; border-radius: 50%; background: var(--o-card); border: 2px solid var(--line); font-size: .8125rem; font-weight: 600; }
    .step.done .dot { background: var(--acc); border-color: var(--acc); color: #fff; animation: pop .45s var(--ease) both; animation-delay: var(--d); }
    .step.current .dot { border-color: var(--acc); color: var(--acc); animation: pulse 1.8s ease-out infinite; }
    .step-text { display: grid; line-height: 1.25; } .step-text b { font-size: .875rem; font-weight: 500; } .step-text small { font-size: .72rem; }
    .step.done, .step.current { color: var(--fg); } .step.current .step-text b { font-weight: 700; }
    .now { display: flex; align-items: center; gap: .85rem; padding: .9rem 1rem; border-radius: 14px; background: var(--soft); animation: up .5s var(--ease) .5s both; }
    .now > div { flex: 1; min-width: 0; } .now b { font-size: .9rem; }
    .now-ic { display: grid; place-items: center; width: 2.1rem; height: 2.1rem; border-radius: 50%; background: var(--o-card); color: var(--acc); flex-shrink: 0; }
    .next { font-size: .75rem; font-weight: 600; padding: .25rem .65rem; border-radius: 999px; background: var(--o-card); border: 1px solid var(--line); white-space: nowrap; }
    .todo { margin-top: .9rem; padding: .9rem 1rem; border-radius: 14px; border: 1px dashed var(--line); animation: up .5s var(--ease) .6s both; }
    .todo b { font-size: .875rem; } .todo ol { margin-top: .5rem; padding-left: 1.2rem; display: grid; gap: .35rem; color: var(--mute); font-size: .875rem; } .todo li::marker { color: var(--acc); font-weight: 700; }

    /* key/value, lines */
    .kv { display: grid; gap: .8rem; } .kv > div { display: grid; gap: .15rem; } .kv dt { font-size: .75rem; color: var(--mute); } .kv dd { font-weight: 500; }
    .lines { display: grid; } .line { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: .8rem 0; border-bottom: 1px solid var(--line); }
    .line > span { display: grid; gap: .1rem; } .amt { font-variant-numeric: tabular-nums; } .amt.neg { color: var(--ok); } .amt.free { color: var(--mute); font-weight: 500; }
    .line .code { display: inline-block; margin-left: .35rem; padding: .05rem .5rem; border-radius: 6px; background: color-mix(in oklab, var(--ok) 14%, transparent); color: var(--ok); font-size: .75rem; font-weight: 600; }
    .line.total { border-bottom: 0; padding-bottom: .2rem; font-size: 1.1rem; font-weight: 700; }
    .eta { display: flex; align-items: center; gap: .45rem; margin-top: .5rem; color: var(--mute); font-size: .8125rem; }

    /* payment */
    .pay { padding: .28rem .75rem; border-radius: 999px; font-size: .75rem; font-weight: 600; white-space: nowrap; color: var(--warn); background: color-mix(in oklab, var(--warn) 15%, transparent); }
    .pay[data-p="paid"] { color: var(--ok); background: color-mix(in oklab, var(--ok) 15%, transparent); }
    .pay[data-p="pending"] { color: var(--o-info); background: color-mix(in oklab, var(--o-info) 14%, transparent); }
    .info { display: flex; gap: .65rem; margin-top: 1rem; padding: .8rem .9rem; border-radius: 12px; background: var(--soft); color: var(--mute); font-size: .8125rem; align-items: flex-start; }
    .info os-icon { margin-top: .1rem; color: var(--acc); } .info.ok { background: color-mix(in oklab, var(--ok) 11%, transparent); color: var(--ok); } .info.ok os-icon { color: var(--ok); }

    /* timeline */
    .tl { list-style: none; padding: 0; display: grid; }
    .tl li { position: relative; display: grid; grid-template-columns: 1.1rem 1fr auto; gap: .85rem; padding-bottom: 1.1rem; animation: up .45s var(--ease) both; animation-delay: calc(var(--d) + 350ms); }
    .tl li:last-child { padding-bottom: 0; }
    .tl li::before { content: ""; position: absolute; z-index: 0; left: calc(.55rem - 1px); top: calc(.15rem + 1.1rem); bottom: -.15rem; width: 2px; background: var(--line); }
    .tl li:last-child::before { display: none; }
    .tl-dot { position: relative; z-index: 1; box-sizing: border-box; width: 1.1rem; height: 1.1rem; border-radius: 50%; border: 2px solid var(--acc); background: var(--o-card); margin-top: .15rem; }
    .tl li:first-child .tl-dot { background: var(--acc); box-shadow: 0 0 0 4px color-mix(in oklab, var(--acc) 18%, transparent); }
    .tl time { white-space: nowrap; }

    /* customer */
    .who { display: flex; gap: .85rem; align-items: center; } .who > div { display: grid; gap: .15rem; min-width: 0; }
    .av { display: grid; place-items: center; width: 2.8rem; height: 2.8rem; border-radius: 50%; background: var(--soft); font-weight: 600; flex-shrink: 0; }
    .lnk { display: inline-flex; align-items: center; gap: .4rem; color: var(--mute); text-decoration: none; font-size: .8125rem; overflow-wrap: anywhere; } .lnk:hover { color: var(--acc); }
    .notes { display: flex; gap: .6rem; margin-top: 1rem; padding: .8rem .9rem; border-radius: 12px; background: var(--soft); color: var(--mute); font-size: .8125rem; }

    /* total bar */
    .total-bar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; padding: 1.4rem 1.6rem; border-radius: 20px; background: #0e0f12; color: #fff;
      animation: up .55s var(--ease) both; animation-delay: calc(var(--i, 0) * 70ms + 60ms); }
    .total-bar p { color: rgb(255 255 255 / .6); font-size: .875rem; } .total-bar b { font-weight: 500; }
    .total-right { display: flex; align-items: center; gap: 1.25rem; flex-wrap: wrap; }
    .total-amt { font-size: 2rem; font-weight: 700; letter-spacing: -.03em; color: var(--acc); font-variant-numeric: tabular-nums; }
    .pay.on-dark { background: rgb(255 255 255 / .1); color: #fff; }

    /* motion */
    @keyframes up { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
    @keyframes pop { 0% { transform: scale(.6); opacity: 0; } 60% { transform: scale(1.1); } 100% { transform: scale(1); opacity: 1; } }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes fill-x { to { transform: scaleX(1); } } @keyframes fill-y { to { transform: scaleY(1); } }
    @keyframes pulse { 0% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--acc) 45%, transparent); } 100% { box-shadow: 0 0 0 10px transparent; } }
    @keyframes blink { 50% { opacity: .35; } }
    @media (prefers-reduced-motion: reduce) { * { animation-duration: .01ms !important; animation-delay: 0ms !important; } }

    /* responsive */
    @media (max-width: 1100px) { .s16, .s14, .s10, .s8 { grid-column: span 24; } }
    @media (max-width: 700px) {
      h1 { font-size: 1.75rem; } .hero { grid-template-columns: 1fr; } .hero-side { justify-items: start; grid-auto-flow: column; align-items: center; justify-content: start; gap: .75rem; }
      .steps { position: relative; isolation: isolate; grid-template-columns: 1fr; gap: 0; }
      .steps::before { content: ""; position: absolute; z-index: 0; top: 1rem; bottom: 1rem; left: calc(1rem - 1px); width: 2px; border-radius: 2px;
        background: linear-gradient(to bottom, var(--acc) 0 var(--progress), var(--line) var(--progress) 100%); }
      .step { z-index: 1; grid-template-columns: 2rem 1fr; justify-items: start; text-align: left; align-items: center; gap: .85rem; padding-bottom: 1.1rem; }
      .step:last-child { padding-bottom: 0; }
      .step::before, .step::after { display: none; }
      .tl li { grid-template-columns: 1.1rem 1fr; } .tl time { grid-column: 2; margin-top: -.6rem; }
      .or-actions { width: 100%; } .or-actions .b { flex: 1; } .total-bar { padding: 1.1rem 1.2rem; } .total-right { width: 100%; justify-content: space-between; }
      .banner { align-items: flex-start; } .banner-text h2 { font-size: .95rem; }
    }
    @media print { .or-bar, .banner { display: none; } .tile, .total-bar { animation: none; box-shadow: none; break-inside: avoid; } }
  `],
})
export class OrderSummaryComponent implements OnChanges {
  @Input({ required: true }) order!: OrderSummary;
  @Input() role: 'admin' | 'customer' = 'customer';
  /** Set true right after checkout to show the "Order placed" banner. */
  @Input() justPlaced = false;
  /** Shop WhatsApp number in international format without "+", e.g. 60123456789 */
  @Input() shopWhatsApp = '60123456789';
  @Output() back = new EventEmitter<void>();
  @Output() payNow = new EventEmitter<string>();
  @Output() cancel = new EventEmitter<string>();
  @Output() advance = new EventEmitter<string>();

  banner = signal(true);
  copied = signal('');
  shownTotal = signal(0);
  private raf = 0;

  get steps() {
    return this.order.service.toLowerCase().includes('iron')
      ? STEPS
      : STEPS.filter(step => step.key !== 'ironing');
  }

  ngOnChanges(c: SimpleChanges) {
    if (c['order']) this.countTo(this.order.total);
    if (c['justPlaced']) this.banner.set(true);
  }

  method() { return METHODS[this.order.payment.method]; }
  private visibleStage(): OrderStage {
    return this.steps.some(step => step.key === this.order.stage)
      ? this.order.stage
      : 'drying';
  }
  idx() { return this.steps.findIndex(s => s.key === this.visibleStage()); }
  progressPercent() { return `${Math.max(0, this.idx()) / Math.max(1, this.steps.length - 1) * 100}%`; }
  stageLabel() { return this.steps[this.idx()]?.label ?? this.visibleStage(); }
  nextLabel() { return this.steps[this.idx() + 1]?.label ?? ''; }
  canAdvance() { return this.idx() < this.steps.length - 1; }
  canCancel() { return this.order.stage === 'received' && this.order.payment.status !== 'paid'; }
  stepTime(key: string) { return this.order.history.find(h => h.key === key)?.at; }
  base() { return this.order.unitPrice * this.order.quantity; }
  timeline() {
    const knownStages = new Set(STEPS.map(step => step.key));
    const visibleStages = new Set(this.steps.map(step => step.key));
    return [...this.order.history]
      .filter(event => !knownStages.has(event.key as OrderStage) || visibleStages.has(event.key as OrderStage))
      .sort((a, b) => +new Date(b.at) - +new Date(a.at));
  }
  firstName() { return this.order.customer.name.split(' ')[0]; }
  initials() { return this.order.customer.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase(); }
  payLabel() { return ({ unpaid: this.order.payment.method === 'shop' ? 'Pay at shop' : 'Awaiting payment', pending: 'Verifying payment', paid: 'Paid' })[this.order.payment.status]; }
  mapsUrl() { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(this.order.address ?? ''); }
  waUrl() { return `https://wa.me/${this.shopWhatsApp}?text=${encodeURIComponent('Hi, I have a question about order ' + this.order.id)}`; }

  placedLine() {
    const when = `${this.fmtDate(this.order.date)}, ${this.order.slot}`;
    return this.order.handover === 'delivery'
      ? `We'll pick up your laundry on ${when}.`
      : `Bring your laundry to the shop on ${when}.`;
  }

  stageDesc() {
    const d = this.order.handover === 'delivery', when = `${this.fmtDate(this.order.date)}, ${this.order.slot}`;
    return ({
      received: d ? `Your order is in. We'll pick up your laundry on ${when}.` : `Your order is in. Bring your laundry on ${when}.`,
      washing: 'Your clothes are in the machine on the right cycle.',
      drying: 'Drying gently so nothing shrinks.',
      ironing: 'Pressing and folding your clothes.',
      ready: d ? 'Packed and waiting for your delivery slot.' : 'Ready at the shop. Show this order number at the counter.',
      collected: 'All done. Thank you for choosing us.',
    })[this.visibleStage()];
  }

  nextSteps(): string[] {
    const o = this.order, when = `${this.fmtDate(o.date)}, ${o.slot}`, out: string[] = [];
    out.push(o.handover === 'delivery' ? `Have your laundry ready at your address on ${when}.` : `Bring your laundry to the shop on ${when}.`);
    out.push(o.handover === 'delivery' ? 'Keep your phone nearby in case we need to reach you.' : `Show order number ${o.id} at the counter.`);
    if (o.payment.status === 'paid') out.push("Nothing to pay. You're all set.");
    else if (o.payment.method === 'shop') out.push(`Pay ${this.rm(o.total)} when you collect your laundry.`);
    else out.push('Complete your payment so we can start washing.');
    return out;
  }

  /** drop-off/pickup slot start + turnaround hours */
  private readyAt() {
    const [y, m, d] = this.order.date.split('-').map(Number), t = /^(\d{1,2}):(\d{2})/.exec(this.order.slot);
    const dt = new Date(y, m - 1, d, t ? +t[1] : 9, t ? +t[2] : 0);
    dt.setHours(dt.getHours() + this.order.turnaroundHours);
    return dt;
  }
  readyText() {
    if (this.order.stage === 'collected') return 'Completed';
    if (this.order.stage === 'ready') return this.order.handover === 'delivery' ? 'Ready for delivery' : 'Ready for collection';
    if (!this.order.date || Number.isNaN(this.readyAt().getTime())) return 'Schedule not recorded';
    return 'Ready around ' + this.readyAt().toLocaleString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
  }

  rm(n: number) { return 'RM ' + n.toFixed(2); }
  fmt(iso: string) {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? 'Date not recorded' : date.toLocaleString('en-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
  }
  fmtDate(iso: string) {
    if (!iso) return 'Not recorded';
    const date = new Date(iso + (iso.length === 10 ? 'T00:00:00' : ''));
    return Number.isNaN(date.getTime()) ? 'Not recorded' : date.toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  }

  copy(text: string, key: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
    this.copied.set(key); setTimeout(() => this.copied() === key && this.copied.set(''), 1800);
  }
  share() { this.copy(location.href, 'link'); }
  printReceipt() {
    const receiptWindow = window.open('', '_blank', 'popup,width=900,height=1050');
    if (!receiptWindow) {
      window.alert('Allow pop-ups for this site to open the receipt for printing.');
      return;
    }

    receiptWindow.opener = null;
    let printed = false;
    const printOnce = () => {
      if (printed || receiptWindow.closed) return;
      printed = true;
      receiptWindow.focus();
      receiptWindow.print();
    };
    receiptWindow.addEventListener('load', printOnce, { once: true });
    receiptWindow.document.open();
    receiptWindow.document.write(this.receiptDocument());
    receiptWindow.document.close();
    // about:blank can already be complete before its load event is registered.
    setTimeout(printOnce, 300);
  }

  private receiptDocument(): string {
    const order = this.order;
    const safe = (value: unknown) => this.escapeReceiptText(value);
    const row = (label: string, value: string, className = '') =>
      `<div class="price-row ${className}"><span>${label}</span><strong>${value}</strong></div>`;
    const pricingRows = [
      `<div class="service-row"><div><strong>${safe(order.service)}</strong><small>${safe(order.quantity)} ${safe(order.unit)} × ${safe(this.rm(order.unitPrice))}</small></div><strong>${safe(this.rm(this.base()))}</strong></div>`,
      ...(order.express ? [row('Express handling <small>(+50%)</small>', safe(this.rm(this.base() * 0.5)))] : []),
      ...(order.deliveryFee > 0 ? [row('Pickup &amp; delivery', safe(this.rm(order.deliveryFee)))] : [row('Drop-off at the shop', 'Free')]),
      ...(order.promo ? [row(`Promo <small>${safe(order.promo.code)}</small>`, `− ${safe(this.rm(order.promo.amount))}`, 'discount')] : []),
    ].join('');
    const contact = [order.customer.phone, order.customer.email]
      .filter(Boolean).map(value => `<span>${safe(value)}</span>`).join('');
    const paid = order.payment.status === 'paid';
    const deliveryLabel = order.handover === 'delivery' ? 'Pickup &amp; delivery' : 'Drop-off at the shop';
    const cardSuffix = order.payment.cardLast4 ? ` · card ending ${safe(order.payment.cardLast4)}` : '';
    const address = order.handover === 'delivery' && order.address
      ? `<div class="detail full"><span>Address</span><strong>${safe(order.address)}</strong></div>` : '';
    const instructions = order.notes?.trim()
      ? `<p class="note">${safe(order.notes)}</p>` : '';

    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt ${safe(order.id)}</title>
<style>
  :root{color-scheme:light;font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#171717;background:#f1f2f4;font-synthesis:none;text-rendering:optimizeLegibility}
  *{box-sizing:border-box}body{margin:0;padding:28px 16px}.sheet{width:min(100%,760px);margin:0 auto;padding:38px 42px;background:#fff;border:1px solid #e4e4e7;border-radius:20px;box-shadow:0 12px 36px #11182712}
  .brandline,.hero,.section-head,.service-row,.price-row,.total,.footerline{display:flex;align-items:center;justify-content:space-between;gap:16px}.brand{display:flex;align-items:center;gap:11px}.mark{width:42px;height:42px;display:grid;place-items:center;border-radius:13px;background:#fff0eb;color:#ee4f2a}.brand-name{font-size:15px;font-weight:750;letter-spacing:-.02em}.brand-sub,.eyebrow,.label,small,.muted,.footer{color:#71717a}.brand-sub{font-size:12px;margin-top:2px}.receipt-tag{font-size:10px;font-weight:800;letter-spacing:.15em;color:#ee4f2a;text-align:right}.receipt-date{font-size:12px;color:#71717a;text-align:right;margin-top:5px}
  .hero{align-items:flex-start;margin-top:30px;padding:22px 0;border-top:1px solid #e4e4e7;border-bottom:1px solid #e4e4e7}.hero h1{font-size:30px;letter-spacing:-.045em;margin:4px 0 3px}.eyebrow{font-size:10px;letter-spacing:.14em;font-weight:800;color:#ee4f2a}.subtitle{font-size:13px;color:#71717a}.status{white-space:nowrap;border-radius:99px;padding:7px 12px;font-weight:700;font-size:12px;color:${paid ? '#15803d' : '#b45309'};background:${paid ? '#dcfce7' : '#fff1db'}}
  .meta{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:20px 0 28px}.detail{display:grid;gap:5px;padding:14px 16px;border:1px solid #e4e4e7;border-radius:12px;min-width:0}.detail.full{grid-column:1/-1}.detail span,.label{font-size:11px;color:#71717a}.detail strong{font-size:13px;line-height:1.45;overflow-wrap:anywhere}.section-head{margin-bottom:12px}.section-head h2{font-size:14px;margin:0}.section-head span{font-size:12px;color:#71717a}
  .items{border-top:1px solid #e4e4e7}.service-row{padding:15px 0;border-bottom:1px solid #e4e4e7}.service-row>div{display:grid;gap:4px}.service-row strong,.price-row strong{font-size:13px}.service-row small{font-size:11px}.price-row{padding:11px 0;border-bottom:1px solid #f0f0f2;font-size:12px;color:#52525b}.price-row small{font-size:11px}.price-row.discount strong{color:#15803d}.total{padding:17px 0 7px;font-weight:750}.total span{font-size:14px}.total strong{font-size:22px;color:#ee4f2a;letter-spacing:-.03em}
  .lower{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:26px}.panel{border:1px solid #e4e4e7;border-radius:12px;padding:16px}.panel h2{font-size:13px;margin:0 0 14px}.panel .detail{border:0;padding:0;margin-top:12px}.note{padding:12px 14px;border-radius:10px;background:#f4f4f5;color:#52525b;font-size:12px;line-height:1.55;white-space:pre-wrap;margin:18px 0 0}.footerline{border-top:1px dashed #d4d4d8;margin-top:26px;padding-top:16px;font-size:11px;color:#71717a}.footerline strong{color:#52525b}.print-button{position:fixed;right:22px;bottom:22px;border:0;border-radius:10px;background:#ee4f2a;color:#fff;font-weight:700;padding:12px 18px;box-shadow:0 8px 24px #ee4f2a44;cursor:pointer}
  @media(max-width:600px){body{padding:12px}.sheet{padding:24px 20px;border-radius:16px}.hero h1{font-size:25px}.lower{grid-template-columns:1fr}}
  @page{size:A4;margin:14mm}@media print{ :root{background:#fff}.no-print{display:none!important}body{padding:0;background:#fff}.sheet{width:100%;max-width:none;margin:0;padding:0;border:0;border-radius:0;box-shadow:none}.hero,.panel,.detail,.service-row,.price-row,.total{break-inside:avoid}.footerline{margin-top:20px} }
</style></head><body><main class="sheet">
  <div class="brandline"><div class="brand"><span class="mark"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5s-7 7.2-7 12a7 7 0 0 0 14 0c0-4.8-7-12-7-12Z"/><path d="M9 16a3 3 0 0 0 3 3"/></svg></span><div><div class="brand-name">Laundry Management</div><div class="brand-sub">Order receipt</div></div></div><div><div class="receipt-tag">PAYMENT RECEIPT</div><div class="receipt-date">Created ${safe(this.fmt(order.createdAt))}</div></div></div>
  <section class="hero"><div><div class="eyebrow">ORDER NUMBER</div><h1>${safe(order.id)}</h1><div class="subtitle">${safe(order.service)} · ${safe(this.stageLabel())}</div></div><span class="status">${paid ? 'Paid' : safe(this.payLabel())}</span></section>
  <section class="meta"><div class="detail"><span>Customer</span><strong>${safe(order.customer.name)}</strong>${contact}</div><div class="detail"><span>Service date</span><strong>${safe(this.fmtDate(order.date))}</strong><span>Time slot · ${safe(order.slot)}</span></div>${address}</section>
  <section><div class="section-head"><h2>Order details</h2><span>${safe(order.quantity)} ${safe(order.unit)}</span></div><div class="items">${pricingRows}</div><div class="total"><span>Total</span><strong>${safe(this.rm(order.total))}</strong></div></section>
  <section class="lower"><div class="panel"><h2>Payment</h2><div class="detail"><span>Method</span><strong>${safe(this.method().label + cardSuffix)}</strong></div><div class="detail"><span>Amount ${paid ? 'paid' : 'due'}</span><strong>${safe(this.rm(order.total))}</strong></div><div class="detail"><span>Status</span><strong>${paid ? 'Paid' : safe(this.payLabel())}</strong></div>${paid && order.payment.paidAt ? `<div class="detail"><span>Paid on</span><strong>${safe(this.fmt(order.payment.paidAt))}</strong></div>` : ''}</div><div class="panel"><h2>${order.handover === 'delivery' ? 'Pickup &amp; delivery' : 'Drop-off'}</h2><div class="detail"><span>Handover</span><strong>${deliveryLabel}</strong></div><div class="detail"><span>Expected completion</span><strong>${safe(this.readyText())}</strong></div></div></section>
  ${instructions}<div class="footerline"><strong>Thank you for choosing Laundry Management.</strong><span>Keep this receipt for your records.</span></div>
</main><button class="print-button no-print" onclick="window.print()">Print receipt</button></body></html>`;
  }

  private escapeReceiptText(value: unknown): string {
    return String(value ?? '').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character]!);
  }

  private countTo(to: number) {
    cancelAnimationFrame(this.raf);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.shownTotal.set(to); return; }
    const from = this.shownTotal(), t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 900);
      this.shownTotal.set(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
}
