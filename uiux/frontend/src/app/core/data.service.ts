import { Injectable, computed, signal } from '@angular/core';

export type Stage = 'received' | 'washing' | 'drying' | 'ironing' | 'ready';
export const STAGES: { key: Stage; label: string }[] = [
  { key: 'received', label: 'Received' },
  { key: 'washing', label: 'Washing' },
  { key: 'drying', label: 'Drying' },
  { key: 'ironing', label: 'Ironing' },
  { key: 'ready', label: 'Ready' },
];
export const stageLabel = (k: Stage) => STAGES.find(s => s.key === k)?.label ?? k;
export const stageBadge = (k: Stage) =>
  ({ received: 'badge-secondary', washing: 'badge-info', drying: 'badge-info', ironing: 'badge-warning', ready: 'badge-success' })[k];

export interface Order { id: string; customer: string; service: string; items: number; stage: Stage; due: string; total: number; express: boolean; }
export interface User { id: number; name: string; email: string; role: 'admin' | 'customer'; status: 'active' | 'inactive'; joined: string; orders: number; }
export interface ServiceItem { id: string; name: string; desc: string; unit: string; unitLabel: string; price: number; turnaround: string; }

// Mock data only. Swap for HttpClient calls when a backend exists.
@Injectable({ providedIn: 'root' })
export class DataService {
  readonly services: ServiceItem[] = [
    { id: 'fold', name: 'Wash & Fold', desc: 'Everyday clothes, washed, dried and folded.', unit: 'per kg', unitLabel: 'kg', price: 3.0, turnaround: '24 hours' },
    { id: 'iron', name: 'Wash & Iron', desc: 'Shirts and office wear, pressed and hung.', unit: 'per kg', unitLabel: 'kg', price: 6.5, turnaround: '48 hours' },
    { id: 'dry', name: 'Dry Clean', desc: 'Suits, dresses and delicate fabrics.', unit: 'per piece', unitLabel: 'pieces', price: 16.0, turnaround: '72 hours' },
    { id: 'bed', name: 'Bedding & Curtains', desc: 'Duvets, bedsheets, curtains and rugs.', unit: 'per piece', unitLabel: 'pieces', price: 22.0, turnaround: '72 hours' },
  ];
  readonly slots = ['09:00 – 11:00', '11:00 – 13:00', '14:00 – 16:00', '16:00 – 18:00'];
  readonly week = [
    { d: 'Mon', v: 420 }, { d: 'Tue', v: 380 }, { d: 'Wed', v: 510 }, { d: 'Thu', v: 465 },
    { d: 'Fri', v: 640 }, { d: 'Sat', v: 720 }, { d: 'Sun', v: 585 },
  ];

  readonly orders = signal<Order[]>([
    { id: 'LD-1046', customer: 'Aisyah Rahman', service: 'Wash & Iron', items: 5, stage: 'ironing', due: '2026-12-08', total: 32.5, express: false },
    { id: 'LD-1045', customer: 'Nurul Huda', service: 'Bedding & Curtains', items: 2, stage: 'drying', due: '2026-12-08', total: 44, express: false },
    { id: 'LD-1044', customer: 'Mei Ling Tan', service: 'Wash & Iron', items: 8, stage: 'ironing', due: '2026-12-06', total: 78, express: true },
    { id: 'LD-1043', customer: 'Hafiz Ismail', service: 'Dry Clean', items: 3, stage: 'received', due: '2026-12-09', total: 48, express: false },
    { id: 'LD-1042', customer: 'Aisyah Rahman', service: 'Wash & Fold', items: 12, stage: 'washing', due: '2026-12-07', total: 36, express: false },
    { id: 'LD-1041', customer: 'Farid Hakim', service: 'Dry Clean', items: 4, stage: 'ready', due: '2026-12-06', total: 64, express: false },
    { id: 'LD-1038', customer: 'Aisyah Rahman', service: 'Wash & Fold', items: 9, stage: 'ready', due: '2026-12-01', total: 27, express: false },
  ]);

  readonly users = signal<User[]>([
    { id: 1, name: 'Hafiz Ismail', email: 'hafiz@laundry.my', role: 'admin', status: 'active', joined: '2026-01-12', orders: 0 },
    { id: 2, name: 'Aina Sofea', email: 'aina@laundry.my', role: 'admin', status: 'active', joined: '2026-02-03', orders: 0 },
    { id: 3, name: 'Aisyah Rahman', email: 'aisyah.r@mail.com', role: 'customer', status: 'active', joined: '2026-03-18', orders: 14 },
    { id: 4, name: 'Mei Ling Tan', email: 'meiling@mail.com', role: 'customer', status: 'active', joined: '2026-04-02', orders: 9 },
    { id: 5, name: 'Farid Hakim', email: 'farid.h@mail.com', role: 'customer', status: 'inactive', joined: '2026-04-21', orders: 3 },
    { id: 6, name: 'Nurul Huda', email: 'nurulhuda@mail.com', role: 'customer', status: 'active', joined: '2026-05-09', orders: 7 },
    { id: 7, name: 'Raj Kumar', email: 'raj.kumar@mail.com', role: 'customer', status: 'active', joined: '2026-06-14', orders: 5 },
    { id: 8, name: 'Siti Aminah', email: 'siti.a@mail.com', role: 'customer', status: 'active', joined: '2026-07-01', orders: 11 },
    { id: 9, name: 'Daniel Lim', email: 'daniel.lim@mail.com', role: 'customer', status: 'inactive', joined: '2026-08-23', orders: 1 },
    { id: 10, name: 'Priya Nair', email: 'priya.n@mail.com', role: 'customer', status: 'active', joined: '2026-09-05', orders: 6 },
    { id: 11, name: 'Zulkifli Hassan', email: 'zul.hassan@mail.com', role: 'customer', status: 'active', joined: '2026-10-17', orders: 4 },
    { id: 12, name: 'Amirul Hakim', email: 'amirul@mail.com', role: 'customer', status: 'active', joined: '2026-11-28', orders: 2 },
  ]);

  readonly openCount = computed(() => this.orders().filter(o => o.stage !== 'ready').length);
  readonly dueToday = computed(() => this.orders().filter(o => o.due === '2026-12-06' && o.stage !== 'ready').length);
  readonly stageCounts = computed(() => STAGES.map(s => ({ ...s, n: this.orders().filter(o => o.stage === s.key).length })));
  private nextOrder = 1047;
  private nextUser = 13;

  myOrders(name: string) {
    const mine = this.orders().filter(o => o.customer === name);
    return mine.length ? mine : this.orders().filter(o => o.customer === 'Aisyah Rahman');
  }
  addOrder(o: Omit<Order, 'id' | 'stage'>): string {
    const id = 'LD-' + this.nextOrder++;
    this.orders.update(l => [{ ...o, id, stage: 'received' }, ...l]);
    return id;
  }
  addUser(u: Pick<User, 'name' | 'email' | 'role'>) {
    this.users.update(l => [{ ...u, id: this.nextUser++, status: 'active', joined: new Date().toISOString().slice(0, 10), orders: 0 }, ...l]);
  }
  toggleUser(id: number) {
    this.users.update(l => l.map(u => u.id === id ? { ...u, status: u.status === 'active' ? 'inactive' : 'active' } : u));
  }
  removeUser(id: number) { this.users.update(l => l.filter(u => u.id !== id)); }
}
