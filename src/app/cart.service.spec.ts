import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';
import { Product } from './shop.service';

const mango: Product = { id: 'm', name: 'Mango', description: '', price: 2.5, unit: 'kg', imageUrl: '', available: true };
const seeds: Product = { id: 's', name: 'Tomato seeds', description: '', price: 1, unit: 'packet', imageUrl: '', available: true };

describe('CartService', () => {
  let cart: CartService;

  beforeEach(() => {
    localStorage.clear();
    cart = TestBed.inject(CartService);
  });

  it('adds items, merges repeats and totals them', () => {
    cart.add(mango);
    cart.add(mango);
    cart.add(seeds);
    expect(cart.items().map((i) => [i.productId, i.qty])).toEqual([['m', 2], ['s', 1]]);
    expect(cart.count()).toBe(3);
    expect(cart.total()).toBe(6);
  });

  it('removes an item when quantity is zero or invalid, and caps large quantities', () => {
    cart.add(mango);
    cart.add(seeds);
    cart.setQty('m', 0);
    cart.setQty('s', NaN);
    expect(cart.items()).toEqual([]);
    cart.add(mango);
    cart.setQty('m', 5000);
    expect(cart.items()[0].qty).toBe(100);
  });

  it('saves the cart to localStorage', () => {
    cart.add(seeds);
    TestBed.tick();
    expect(JSON.parse(localStorage.getItem('shop-cart')!)[0].productId).toBe('s');
  });

  it('adds a chosen quantity on top of what is already in the cart', () => {
    cart.add(mango, 3);
    cart.add(mango, 2);
    expect(cart.items()[0].qty).toBe(5);
    cart.add(seeds, 0);
    expect(cart.items().length).toBe(1);
  });
});
