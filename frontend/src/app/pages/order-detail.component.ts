import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { DataService, Order } from '../core/data.service';
import { OrderStage, OrderSummary, OrderSummaryComponent, PayMethod } from './order-summary.component';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [OrderSummaryComponent, RouterLink],
  template: `
    <div class="page">
      @if (loading()) {
        <section class="card order-state" role="status"><span class="spinner"></span> Loading order record…</section>
      } @else if (failed()) {
        <section class="card order-state error-state" role="alert">
          <span>Could not load this order record.</span>
          @if (data.ordersError()) { <button class="link-orange" (click)="data.refreshOrders()">Retry orders</button> }
          @if (isCustomer() && data.usersError()) { <button class="link-orange" (click)="data.refreshUsers()">Retry customer access</button> }
        </section>
      } @else if (summary(); as orderSummary) {
        <app-order-summary
          [order]="orderSummary"
          [role]="roleFor(orderSummary)"
          [justPlaced]="justPlaced"
          (back)="router.navigateByUrl('/dashboard')"
          (payNow)="onPayNow($event)"
          (cancel)="onCancel($event)"
          (advance)="onAdvance($event)"
          (markPaid)="onMarkPaid($event)" />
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
    :host .order-state { display: flex; align-items: center; gap: .75rem; padding: 1.5rem; }
  `],
})
export class OrderDetailComponent {
  private route = inject(ActivatedRoute);
  router = inject(Router);
  auth = inject(AuthService);
  data = inject(DataService);

  isCustomer = computed(() => this.auth.user()?.role === 'customer');
  loading = computed(() => this.data.ordersLoading() || (this.isCustomer() && this.data.usersLoading()));
  failed = computed(() => this.data.ordersError() || (this.isCustomer() && this.data.usersError()));
  justPlaced = window.history.state?.justPlaced === true;

  private record = computed(() => {
    const order = this.data.orders().find(candidate => candidate.id === this.route.snapshot.paramMap.get('id'));
    if (!order) return null;
    if (!this.isCustomer()) return order;
    return this.data.myOrders(this.auth.user()?.email ?? '').some(candidate => candidate.id === order.id) ? order : null;
  });

  summary = computed(() => {
    const record = this.record();
    return record ? this.toSummary(record) : null;
  });

  roleFor(orderSummary: OrderSummary): 'admin' | 'customer' {
    return this.auth.user()?.role === 'admin' ? 'admin' : 'customer';
  }

  private toSummary(record: Order): OrderSummary {
    // createdAt was added to the API recently. Older deployed WAR files may not
    // return it yet, so tolerate that response until Tomcat is redeployed.
    const createdAt = record.createdAt?.replace(' ', 'T') ?? '';
    const customer = this.data.users().find(user => user.name.toLowerCase() === record.customer.toLowerCase());
    const mappedMethod: Record<string, PayMethod> = {
      CASH: 'shop', CARD: 'card', BANK_TRANSFER: 'fpx', E_WALLET: 'tng', OTHER: 'shop',
    };
    const paid = (record.amountPaid ?? 0) >= record.total && record.total > 0;
    // The database records completed payments but has no payment-intent state.
    const paymentStatus = paid ? 'paid' : 'unpaid';
    const service = this.data.services().find(item => record.service.split(', ').includes(item.name));
    const quantity = record.items || 1;
    const unitPrice = record.unitPrice ?? service?.price ?? record.total / quantity;
    const turnaroundMatch = service?.turnaround.match(/(\d+(?:\.\d+)?)\s*(hour|day)/i);
    const turnaroundHours = record.turnaroundHours ?? (turnaroundMatch
      ? Number(turnaroundMatch[1]) * (/day/i.test(turnaroundMatch[2]) ? 24 : 1)
      : 36);
    const stage = record.stage as OrderStage;

    return {
      id: record.id,
      createdAt,
      stage,
      service: record.service,
      quantity,
      unit: service?.unitLabel ?? 'items',
      unitPrice,
      express: record.express ?? false,
      deliveryFee: record.deliveryFee ?? 0,
      total: record.total,
      turnaroundHours,
      handover: record.handoverMethod === 'DELIVERY' ? 'delivery' : 'self',
      date: record.scheduledAt?.slice(0, 10) ?? '',
      slot: record.scheduledSlot ?? 'Time not recorded',
      ...(record.deliveryAddress ? { address: record.deliveryAddress } : {}),
      ...(record.promoCode && (record.promoDiscount ?? 0) > 0
        ? { promo: { code: record.promoCode, amount: record.promoDiscount! } }
        : {}),
      payment: {
        method: mappedMethod[record.paymentMethod ?? ''] ?? 'shop',
        status: paymentStatus,
        ...(record.paidAt ? { paidAt: record.paidAt.replace(' ', 'T') } : {}),
      },
      customer: { name: record.customer, email: customer?.email, phone: record.customerPhone ?? undefined },
      notes: record.notes ?? undefined,
      history: [
        ...(createdAt ? [{ key: 'placed', label: 'Order placed', at: createdAt, note: `${record.service} · ${quantity} ${service?.unitLabel ?? 'items'}` }] : []),
        ...(record.history ?? []).map(event => ({ ...event, at: event.at.replace(' ', 'T'), note: event.note ?? undefined })),
        ...(record.paidAt ? [{ key: 'paid', label: 'Payment received', at: record.paidAt.replace(' ', 'T') }] : []),
      ],
    };
  }

  onPayNow(orderId: string) {
    // TODO: connect to a payment initiation endpoint. The backend currently has no payment endpoint.
    console.info('Payment initiation is not available yet for order', orderId);
  }

  onCancel(orderId: string) {
    // TODO: connect to an order cancellation endpoint. The backend currently has no cancellation endpoint.
    console.info('Order cancellation is not available yet for order', orderId);
  }

  onAdvance(orderId: string) {
    // TODO: connect to an order-stage update endpoint. The backend currently has no stage update endpoint.
    console.info('Order stage updates are not available yet for order', orderId);
  }

  onMarkPaid(orderId: string) {
    // TODO: connect to a payment recording endpoint. The backend currently has no payment endpoint.
    console.info('Payment recording is not available yet for order', orderId);
  }
}
