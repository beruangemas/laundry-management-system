import { HttpClient } from '@angular/common/http';
import { Injectable, computed, signal, WritableSignal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { apiUrl } from './api-url';

export type Stage = 'received' | 'washing' | 'drying' | 'ironing' | 'ready' | 'collected' | 'cancelled';
export const STAGES: { key: Stage; label: string }[] = [
  { key: 'received', label: 'Received' }, { key: 'washing', label: 'Washing' },
  { key: 'drying', label: 'Drying' }, { key: 'ironing', label: 'Ironing' }, { key: 'ready', label: 'Ready' }, { key: 'collected', label: 'Collected' }, { key: 'cancelled', label: 'Cancelled' },
];
export const stageLabel = (k: Stage) => STAGES.find(s => s.key === k)?.label ?? k;
export const stageBadge = (k: Stage) =>
  ({ received: 'badge-secondary', washing: 'badge-info', drying: 'badge-info', ironing: 'badge-warning', ready: 'badge-success', collected: 'badge-success', cancelled: 'badge-secondary' })[k];

export interface OrderHistory { key: string; label: string; at: string; note?: string | null; }
export interface Order { id: string; locationId: number; location: string; customer: string; customerPhone?: string | null; service: string; items: number; stage: Stage; due: string | null; createdAt?: string | null; total: number; unitPrice?: number | null; paymentMethod: string | null; handoverMethod?: 'SHOP' | 'DELIVERY' | null; scheduledAt?: string | null; scheduledSlot?: string | null; deliveryAddress?: string | null; express?: boolean; deliveryFee?: number; promoCode?: string | null; promoDiscount?: number; turnaroundHours?: number; amountPaid: number | null; paidAt?: string | null; notes?: string | null; history?: OrderHistory[]; }
export interface CreateOrderRequest { customerEmail: string; serviceId: string; quantity: number; express: boolean; handoverMethod: 'SHOP' | 'DELIVERY'; date: string; slot: string; address: string | null; promoCode: string | null; paymentMethod: 'fpx' | 'card' | 'tng' | 'cash'; notes: string | null; }
export interface User { id: string; name: string; email: string; role: 'admin' | 'staff' | 'customer'; status: 'active' | 'inactive'; joined: string; orders: number; }
export interface ServiceItem { id: string; name: string; desc: string | null; unit: string; unitLabel: string; price: number; turnaround: string; }
export interface ShopLocation { id: number; code: string; name: string; addressLine: string | null; city: string | null; state: string | null; postcode: string | null; contactNumber: string | null; active: boolean; }

@Injectable({ providedIn: 'root' })
export class DataService {
  readonly slots = ['09:00 – 11:00', '11:00 – 13:00', '14:00 – 16:00', '16:00 – 18:00'];

  readonly orders = signal<Order[]>([]);
  readonly services = signal<ServiceItem[]>([]);
  readonly users = signal<User[]>([]);
  readonly locations = signal<ShopLocation[]>([]);
  readonly ordersLoading = signal(true);
  readonly servicesLoading = signal(true);
  readonly usersLoading = signal(true);
  readonly locationsLoading = signal(true);
  readonly ordersError = signal(false);
  readonly servicesError = signal(false);
  readonly usersError = signal(false);
  readonly locationsError = signal(false);

  readonly openCount = computed(() => this.orders().filter(o => o.stage !== 'ready' && o.stage !== 'collected' && o.stage !== 'cancelled').length);
  readonly dueToday = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return this.orders().filter(o => o.due === today && o.stage !== 'ready' && o.stage !== 'collected' && o.stage !== 'cancelled').length;
  });
  readonly stageCounts = computed(() => STAGES.map(s => ({ ...s, n: this.orders().filter(o => o.stage === s.key).length })));
  readonly totalRevenue = computed(() => this.orders().reduce((sum, order) => sum + order.total, 0));

  constructor(private http: HttpClient) {
    this.refreshUsers();
    this.refreshServices();
    this.refreshOrders();
    this.refreshLocations();
  }

  refreshUsers() {
    this.load('/api/users', this.users, this.usersLoading, this.usersError, 'Could not load employees and customers.');
  }

  refreshServices() {
    this.load('/api/services', this.services, this.servicesLoading, this.servicesError, 'Could not load services.');
  }

  refreshOrders() {
    this.ordersLoading.set(true);
    this.ordersError.set(false);
    this.http.get<Order[]>(apiUrl('/api/orders')).subscribe({
      next: rows => {
        // Keep an order created during an overlapping initial fetch. A GET that
        // began before checkout committed can otherwise overwrite that new row.
        const merged = new Map(this.orders().map(order => [order.id, order]));
        rows.forEach(order => merged.set(order.id, order));
        this.orders.set([...merged.values()]);
        this.ordersLoading.set(false);
      },
      error: error => {
        console.error('Could not load orders.', error);
        this.ordersError.set(true);
        this.ordersLoading.set(false);
      },
    });
  }

  createOrder(request: CreateOrderRequest): Observable<Order> {
    return this.http.post<Order>(apiUrl('/api/orders'), request).pipe(
      tap(order => this.orders.update(current => [order, ...current.filter(item => item.id !== order.id)])),
    );
  }

  refreshLocations() {
    this.load('/api/locations', this.locations, this.locationsLoading, this.locationsError, 'Could not load shop locations.');
  }

  myOrders(email: string) {
    const normalized = email.trim().toLowerCase();
    const user = this.users().find(candidate => candidate.email.toLowerCase() === normalized);
    if (!user) return [];
    return this.orders().filter(order => order.customer.toLowerCase() === user.name.toLowerCase());
  }

  private load<T>(path: string, target: WritableSignal<T[]>, loading: WritableSignal<boolean>,
                  failed: WritableSignal<boolean>, message: string) {
    loading.set(true);
    failed.set(false);
    this.http.get<T[]>(apiUrl(path)).subscribe({
      next: rows => { target.set(rows); loading.set(false); },
      error: error => {
        console.error(message, error);
        target.set([]);
        failed.set(true);
        loading.set(false);
      },
    });
  }
}
