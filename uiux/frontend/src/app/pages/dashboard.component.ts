import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { DataService, Order, STAGES, stageLabel } from '../core/data.service';
import { CountUpDirective } from '../ui/count-up.directive';
import { IconComponent } from '../ui/icon.component';
import { Option, SelectComponent } from '../ui/select.component';

const FACTOR: Record<string, number> = { '7': 1, '30': 4.3, '90': 13 };

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, SelectComponent, CountUpDirective],
  template: `
    <!-- Greeting row (shared) -->
    <div class="hero">
      <div class="date"><b>{{ day }}</b><span>{{ weekday }},<br>{{ month }}</span></div>
      <a class="btn btn-dark btn-pill" [routerLink]="admin() ? '/users' : '/checkout'">{{ admin() ? 'Show my users' : 'Show my orders' }} <app-icon name="arrow-right" /></a>
      <button class="icon-circle" aria-label="Calendar"><app-icon name="calendar" /></button>
      <div class="hello">
        <h1>Hey, {{ firstName() }} 👋</h1>
        <p class="muted">{{ admin() ? 'Your whole shop, one glance.' : 'Track your laundry or book a pickup.' }}</p>
      </div>
      <button class="icon-circle dark" aria-label="Voice order" title="Voice order"><app-icon name="mic" /></button>
    </div>

    @if (loading()) {
      <div class="bento">
        @for (c of [5,4,3,4,3,5]; track $index) { <div class="tile skeleton" [class]="'tile skeleton c' + c" style="height:178px"></div> }
        <div class="tile skeleton c24" style="height:200px"></div>
      </div>
    } @else if (admin()) {
      <!-- ================= ADMIN ================= -->
      <div class="bento">
        <div class="tile c5" style="--i:0">
          <div class="row-between">
            <span class="dots-2"><i></i><i></i></span>
            <ui-select [compact]="true" [options]="branchOpts" [(ngModel)]="branch" />
          </div>
          <div class="acct-title">{{ branchLabel() }}</div>
          <p class="muted small">2 counters · open until 6 pm</p>
          <div class="row-gap" style="margin:.9rem 0 .75rem">
            <a class="btn btn-dark btn-pill" routerLink="/users" [queryParams]="{add: 1}">Add user</a>
            <a class="btn btn-outline btn-pill" routerLink="/users">Users</a>
          </div>
          <div class="row-between small"><span class="muted">Active staff <b class="fg">4/4</b></span><a class="link-orange" routerLink="/users">Manage</a></div>
        </div>

        <div class="tile c4" style="--i:1">
          <div class="row-between"><span class="muted">Total revenue</span><ui-select [compact]="true" [options]="rangeOpts" [ngModel]="rev()" (ngModelChange)="rev.set($event)" /></div>
          <div class="big">RM <span [countUp]="revenue()" [decimals]="0"></span></div>
          <div class="row-between" style="margin-top:.6rem"><span class="muted">Orders</span><ui-select [compact]="true" [options]="rangeOpts" [ngModel]="ord()" (ngModelChange)="ord.set($event)" /></div>
          <div class="big sm"><span [countUp]="orderTotal()"></span></div>
          <a class="link-orange small" routerLink="/users">View full analytics <app-icon name="arrow-right" [size]="12" /></a>
        </div>

        <div class="tile c3 center-tile" style="--i:2">
          <span class="lock-circle"><app-icon name="lock" [size]="18" /></span>
          <b>Quality check</b>
          <p class="muted small">Nothing goes out until it's checked.</p>
        </div>

        <div class="tile c4" style="--i:3">
          <div class="row-between"><b>62 days busy</b><span class="muted small">Dec</span></div>
          <div class="dotgrid">
            @for (d of dots; track $index) { <i [class]="'l' + d" [style.--i]="$index"></i> }
          </div>
          <div class="row-between small muted" style="margin-top:.5rem"><span>Oct</span><span>530 orders in the last 9 weeks</span></div>
        </div>

        <div class="tile c3 center-tile" style="--i:4">
          <div class="ring-box">
            <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" class="ring-bg"/><circle cx="50" cy="50" r="44" class="ring-fg" style="--off:200" /></svg>
            <div class="ring-text"><b>+12%</b><small>Growth rate</small></div>
          </div>
          <p class="muted small">Orders vs the last 30 days.</p>
        </div>

        <div class="tile c5" style="--i:5">
          <div class="row-between">
            <span class="icon-tint"><app-icon name="trend" [size]="16" /></span>
            <button class="icon-plain" aria-label="More"><app-icon name="more" /></button>
          </div>
          <div class="big">RM <span [countUp]="weekTotal"></span></div>
          <svg class="spark" viewBox="0 0 200 56" preserveAspectRatio="none" aria-hidden="true"><path [attr.d]="path" pathLength="1" /></svg>
          <div class="row-between small"><span><b>Top service</b> <span class="muted">Wash &amp; Iron · 38% of orders</span></span><span class="delta">+8.4%</span></div>
        </div>
      </div>

      <!-- On-time panel -->
      <section class="panel-dark">
        <div class="pd-left">
          <span class="pd-kicker"><span class="pd-dot"></span> ON-TIME TEST · LAST 90 DAYS</span>
          <h2>214 of 216 orders went out on time</h2>
          <p>Two were late. A rescheduled pickup is now flagged automatically.</p>
          <div class="pd-nums">
            <div><b>216</b><small>orders</small></div><div><b>2</b><small>late</small></div><div><b>1.6 d</b><small>avg turnaround</small></div>
          </div>
        </div>
        <div class="pd-right">
          <div class="pd-legend"><span>EACH SQUARE IS ONE ORDER, SEP TO NOV</span><span><i class="sq-key"></i> Went out on time <i class="sq-key red"></i> Went out late</span></div>
          <div class="squares">
            @for (s of squares; track $index) {
              <i [class.red]="s" [style.--i]="$index">
                @if (s) { <span class="sq-tip"><small>{{ s === 1 ? 'LD-0988 · AISYAH R.' : 'LD-1017 · FARID H.' }}</small><b>Went out late</b><small>Reason <u>{{ s === 1 ? 'Pickup was rescheduled' : 'Dry-clean queue was full' }}</u></small></span> }
              </i>
            }
          </div>
        </div>
      </section>

      <div class="bento">
        <div class="tile c5" style="--i:0">
          <div class="row-between"><b>Orders by service</b><ui-select [compact]="true" [options]="rangeOpts" [ngModel]="'90'" /></div>
          <div class="bubbles">
            <div class="bub b1"><span>1.7K</span><div class="bub b2"><span>640</span><div class="bub b3"><span>212</span></div></div></div>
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
              <b class="big"><span [countUp]="data.orders().length"></span></b>
              <span class="muted small">orders in your shop</span>
              <div class="mini-bars">
                @for (s of data.stageCounts(); track s.key; let i = $index) { <i [style.height.%]="s.n / maxStage() * 100" [style.animation-delay.ms]="i * 70" [title]="s.label + ': ' + s.n"></i> }
              </div>
            </div>
            <div class="mgr-list">
              <b>Recent orders</b>
              @for (o of managed(); track o.id; let i = $index) {
                <div class="li" [style.--i]="i">
                  <span class="li-ic" [class.ready]="o.stage === 'ready'"><app-icon name="shirt" [size]="14" /></span>
                  <span class="li-text">{{ o.id }} · {{ o.customer }} · {{ o.service }}</span>
                  <app-icon name="chevron-right" [size]="14" />
                </div>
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
          <div class="kv"><span>Due today</span><b><span [countUp]="data.dueToday()"></span></b></div>
          <div class="kv"><span>Express orders</span><b><span [countUp]="expressN()"></span></b></div>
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
            <a class="btn btn-outline btn-pill" href="#history">History</a>
          </div>
          <div class="row-between small"><span class="muted">Loyalty points <b class="fg">240</b></span><a class="link-orange" routerLink="/checkout">Use points</a></div>
        </div>

        <div class="tile c4" style="--i:1">
          <div class="row-between"><span class="muted">Total spent</span><ui-select [compact]="true" [options]="rangeOpts" [ngModel]="rev()" (ngModelChange)="rev.set($event)" /></div>
          <div class="big">RM <span [countUp]="spent()" [decimals]="2"></span></div>
          <div class="row-between" style="margin-top:.6rem"><span class="muted">Orders</span><span class="chip-static">{{ mine().length }} total</span></div>
          <div class="big sm"><span [countUp]="mine().length"></span></div>
          <a class="link-orange small" routerLink="/checkout">Book another <app-icon name="arrow-right" [size]="12" /></a>
        </div>

        <div class="tile c3 center-tile" style="--i:2">
          <span class="lock-circle"><app-icon name="truck" [size]="18" /></span>
          <b>Free pickup</b>
          <p class="muted small">On orders over RM 50.</p>
        </div>

        <div class="tile c4" style="--i:3">
          <div class="row-between"><b>12 weeks in a row</b><span class="muted small">Dec</span></div>
          <div class="dotgrid">
            @for (d of dots; track $index) { <i [class]="'l' + d" [style.--i]="$index"></i> }
          </div>
          <div class="row-between small muted" style="margin-top:.5rem"><span>Oct</span><span>Your laundry streak</span></div>
        </div>

        <div class="tile c3 center-tile" style="--i:4">
          <div class="ring-box">
            <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" class="ring-bg"/><circle cx="50" cy="50" r="44" class="ring-fg" style="--off:77" /></svg>
            <div class="ring-text"><b>72%</b><small>To free wash</small></div>
          </div>
          <p class="muted small">Next reward at 330 points.</p>
        </div>

        <div class="tile c5" style="--i:5">
          <div class="row-between"><span class="icon-tint"><app-icon name="trend" [size]="16" /></span><button class="icon-plain" aria-label="More"><app-icon name="more" /></button></div>
          <div class="big">RM <span [countUp]="spent()" [decimals]="2"></span></div>
          <svg class="spark" viewBox="0 0 200 56" preserveAspectRatio="none" aria-hidden="true"><path [attr.d]="path" pathLength="1" /></svg>
          <div class="row-between small"><span><b>Favourite</b> <span class="muted">Wash &amp; Fold</span></span><span class="delta">+4.1%</span></div>
        </div>
      </div>

      <div class="bento">
        <div class="tile c5" style="--i:0">
          <div class="row-between"><b>Spend by service</b><ui-select [compact]="true" [options]="rangeOpts" [ngModel]="'90'" /></div>
          <div class="bubbles">
            <div class="bub b1"><span>RM 96</span><div class="bub b2"><span>RM 62</span><div class="bub b3"><span>RM 32</span></div></div></div>
          </div>
        </div>

        <div class="tile c14" style="--i:1" id="history">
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
            @for (o of mine(); track o.id; let i = $index) {
              <div class="li" [style.--i]="i">
                <span class="li-ic" [class.ready]="o.stage === 'ready'"><app-icon name="shirt" [size]="14" /></span>
                <span class="li-text">{{ o.id }} · {{ o.service }} · {{ o.due }}</span>
                <span class="muted small">{{ label(o.stage) }} · RM {{ o.total.toFixed(2) }}</span>
                <app-icon name="chevron-right" [size]="14" />
              </div>
            }
          </div>
        </div>

        <div class="tile c5" style="--i:2">
          <div class="row-between"><span></span><button class="icon-plain" aria-label="More"><app-icon name="more" /></button></div>
          <div class="kv"><span>In progress</span><b><span [countUp]="progressN()"></span></b></div>
          <div class="kv"><span>Ready for pickup</span><b><span [countUp]="readyN()"></span></b></div>
          <div class="kv"><span>Completed</span><b><span [countUp]="mine().length - progressN()"></span></b></div>
        </div>
      </div>
    }
  `,
})
export class DashboardComponent implements OnInit {
  data = inject(DataService); auth = inject(AuthService);
  stages = STAGES; label = stageLabel;
  loading = signal(true);
  now = new Date();
  day = this.now.getDate();
  weekday = this.now.toLocaleDateString('en-US', { weekday: 'short' });
  month = this.now.toLocaleDateString('en-US', { month: 'long' });

  rangeOpts: Option[] = [{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }, { value: '90', label: '90 days' }];
  branchOpts: Option[] = [{ value: 'bangi', label: 'Bandar Baru Bangi' }, { value: 'kajang', label: 'Kajang' }, { value: 'putrajaya', label: 'Putrajaya' }];
  branch = 'bangi';
  rev = signal('30'); ord = signal('30');
  tab = signal<'all' | 'ready' | 'progress'>('all'); oq = signal('');

  weekTotal = this.data.week.reduce((a, w) => a + w.v, 0);
  path = smooth(this.data.week.map(w => w.v));
  dots = Array.from({ length: 120 }, (_, i) => ((i * 37) % 11 > 3 ? 1 + ((i * 13) % 4) : 0));
  squares = Array.from({ length: 216 }, (_, i) => (i === 87 ? 1 : i === 150 ? 2 : 0));

  admin = computed(() => this.auth.user()?.role === 'admin');
  firstName = computed(() => (this.auth.user()?.name ?? '').split(' ')[0]);
  branchLabel = computed(() => this.branchOpts.find(b => b.value === this.branch)?.label ?? '');
  revenue = computed(() => Math.round(this.weekTotal * FACTOR[this.rev()]));
  orderTotal = computed(() => Math.round(118 * FACTOR[this.ord()]));
  maxStage = computed(() => Math.max(1, ...this.data.stageCounts().map(s => s.n)));
  expressN = computed(() => this.data.orders().filter(o => o.express).length);
  stageN = (k: string) => this.data.orders().filter(o => o.stage === k).length;
  managed = computed(() => {
    const q = this.oq().toLowerCase().trim();
    return this.data.orders().filter(o =>
      (this.tab() === 'all' || (this.tab() === 'ready' ? o.stage === 'ready' : o.stage !== 'ready' && (o.express || o.stage === 'received'))) &&
      (!q || (o.id + o.customer + o.service).toLowerCase().includes(q))).slice(0, 6);
  });

  mine = computed<Order[]>(() => this.data.myOrders(this.auth.user()?.name ?? ''));
  active = computed(() => this.mine().find(o => o.stage !== 'ready'));
  idx = computed(() => STAGES.findIndex(s => s.key === this.active()?.stage));
  spent = computed(() => this.mine().reduce((a, o) => a + o.total, 0) * (FACTOR[this.rev()] / 4.3));
  progressN = computed(() => this.mine().filter(o => o.stage !== 'ready').length);
  readyN = computed(() => this.mine().filter(o => o.stage === 'ready').length);

  ngOnInit() { setTimeout(() => this.loading.set(false), 650); }
}

function smooth(v: number[], w = 200, h = 56): string {
  const max = Math.max(...v), min = Math.min(...v);
  const xs = v.map((_, i) => (i * w) / (v.length - 1));
  const ys = v.map(x => h - 4 - ((x - min) / (max - min || 1)) * (h - 12));
  let d = `M${xs[0]},${ys[0]}`;
  for (let i = 1; i < v.length; i++) { const cx = (xs[i - 1] + xs[i]) / 2; d += ` C${cx},${ys[i - 1]} ${cx},${ys[i]} ${xs[i]},${ys[i]}`; }
  return d;
}
