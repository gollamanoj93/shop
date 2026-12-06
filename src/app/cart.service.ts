import { computed, effect, Injectable, signal } from '@angular/core';
import { OrderItem, Product } from './shop.service';

const KEY = 'shop-cart';
/** Most of one product a customer can order. */
export const MAX_QTY = 100;

@Injectable({ providedIn: 'root' })
export class CartService {
  readonly items = signal<OrderItem[]>(load());
  readonly count = computed(() => this.items().reduce((n, i) => n + i.qty, 0));
  readonly total = computed(() => this.items().reduce((sum, i) => sum + i.price * i.qty, 0));

  constructor() {
    effect(() => localStorage.setItem(KEY, JSON.stringify(this.items())));
  }

  add(p: Product, qty = 1) {
    const existing = this.items().find((i) => i.productId === p.id);
    if (!existing) {
      this.items.update((list) => [...list, { productId: p.id, name: p.name, price: p.price, unit: p.unit, qty: 0 }]);
    }
    // setQty applies the same rounding, cap and removal-at-zero rules as the cart page.
    this.setQty(p.id, (existing?.qty ?? 0) + qty);
  }

  setQty(productId: string, qty: number) {
    qty = Math.floor(qty);
    if (!(qty > 0)) return this.remove(productId);
    this.items.update((list) => list.map((i) => (i.productId === productId ? { ...i, qty: Math.min(qty, MAX_QTY) } : i)));
  }

  remove(productId: string) {
    this.items.update((list) => list.filter((i) => i.productId !== productId));
  }

  clear() {
    this.items.set([]);
  }
}

function load(): OrderItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
