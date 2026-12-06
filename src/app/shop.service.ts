import { Injectable } from '@angular/core';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  Query,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { map, Observable, shareReplay } from 'rxjs';
import { auth, db } from './firebase';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  imageUrl: string;
  available: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  unit: string;
  qty: number;
}

export type OrderStatus = 'new' | 'confirmed' | 'delivered' | 'cancelled';

export interface Order {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  note: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: Timestamp | null;
}

/** Live Firestore query as an Observable; unsubscribes from Firestore when the last subscriber leaves. */
function live<T>(q: Query): Observable<T[]> {
  return new Observable<T[]>((sub) =>
    onSnapshot(
      q,
      (snap) => sub.next(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T)),
      (err) => sub.error(err),
    ),
  ).pipe(shareReplay({ bufferSize: 1, refCount: true }));
}

@Injectable({ providedIn: 'root' })
export class ShopService {
  readonly products$ = live<Product>(query(collection(db, 'products'), orderBy('name')));
  readonly availableProducts$ = this.products$.pipe(map((list) => list.filter((p) => p.available)));

  readonly user$ = new Observable<User | null>((sub) => onAuthStateChanged(auth, (u) => sub.next(u))).pipe(
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  /** Only subscribe when signed in as admin: security rules reject everyone else. */
  orders$(): Observable<Order[]> {
    return live<Order>(query(collection(db, 'orders'), orderBy('createdAt', 'desc')));
  }

  addProduct(p: Omit<Product, 'id'>) {
    return addDoc(collection(db, 'products'), p);
  }

  updateProduct(id: string, p: Partial<Omit<Product, 'id'>>) {
    return updateDoc(doc(db, 'products', id), p);
  }

  placeOrder(o: Omit<Order, 'id' | 'status' | 'createdAt'>) {
    return addDoc(collection(db, 'orders'), { ...o, status: 'new', createdAt: serverTimestamp() });
  }

  setOrderStatus(id: string, status: OrderStatus) {
    return updateDoc(doc(db, 'orders', id), { status });
  }

  login(email: string, password: string) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  logout() {
    return signOut(auth);
  }
}
