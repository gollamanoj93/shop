import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, of } from 'rxjs';
import { CartService, MAX_QTY } from '../cart.service';
import { Product, ShopService } from '../shop.service';


@Component({
  selector: 'app-shop-page',
  imports: [AsyncPipe, CurrencyPipe, MatCardModule, MatButtonModule, MatIconModule, MatProgressBarModule],
  template: `
    @if (products$ | async; as products) {
      @if (products === 'error') {
        <p class="msg">Could not load products. Please try again later.</p>
      } @else if (products.length === 0) {
        <p class="msg">No products available right now.</p>
      } @else {
        <div class="grid">
          @for (p of products; track p.id) {
            <mat-card appearance="outlined">
              @if (p.imageUrl) {
                <img mat-card-image [src]="p.imageUrl" [alt]="p.name" />
              }
              <mat-card-header>
                <mat-card-title>{{ p.name }}</mat-card-title>
                <mat-card-subtitle>{{ p.price | currency }} / {{ p.unit }}</mat-card-subtitle>
              </mat-card-header>
              <mat-card-content><p>{{ p.description }}</p></mat-card-content>
              <mat-card-actions class="actions">
                <div class="stepper" role="group" [attr.aria-label]="'Quantity of ' + p.name">
                  <button mat-icon-button (click)="step(p.id, -1)" [disabled]="qtyOf(p.id) <= 0" aria-label="Decrease">
                    <mat-icon>remove</mat-icon>
                  </button>
                  <input
                    type="number"
                    min="0"
                    [max]="max"
                    [value]="qtyOf(p.id)"
                    (input)="setQty(p.id, $any($event.target).valueAsNumber)"
                    [attr.aria-label]="'Quantity of ' + p.name"
                  />
                  <button mat-icon-button (click)="step(p.id, 1)" [disabled]="qtyOf(p.id) >= max" aria-label="Increase">
                    <mat-icon>add</mat-icon>
                  </button>
                </div>
                <button mat-flat-button (click)="add(p)" [disabled]="qtyOf(p.id) <= 0">Add to cart</button>
              </mat-card-actions>
            </mat-card>
          }
        </div>
      }
    } @else {
      <mat-progress-bar mode="indeterminate" />
    }
  `,
  styles: `
    .grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
    img { height: 180px; object-fit: cover; }
    .msg { text-align: center; margin-top: 48px; }
    .actions { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .stepper { display: flex; align-items: center; border: 1px solid var(--mat-sys-outline-variant); border-radius: 24px; }
    .stepper input { width: 44px; text-align: center; border: none; background: transparent; font: inherit; color: inherit; -moz-appearance: textfield; }
    .stepper input::-webkit-inner-spin-button, .stepper input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
  `,
})
export class ShopPage {
  private readonly cart = inject(CartService);
  private readonly snack = inject(MatSnackBar);

  protected readonly max = MAX_QTY;
  /** Quantity chosen on each card before it goes into the cart; starts at 0 so the button starts disabled. */
  private readonly qty = signal<Record<string, number>>({});

  protected readonly products$ = inject(ShopService).availableProducts$.pipe(
    catchError(() => of('error' as const)),
  );

  qtyOf(id: string) {
    return this.qty()[id] ?? 0;
  }

  step(id: string, delta: number) {
    this.setQty(id, this.qtyOf(id) + delta);
  }

  setQty(id: string, value: number) {
    const n = Number.isFinite(value) ? Math.min(Math.max(Math.floor(value), 0), MAX_QTY) : 0;
    this.qty.update((q) => ({ ...q, [id]: n }));
  }

  add(p: Product) {
    const n = this.qtyOf(p.id);
    if (n <= 0) return;
    this.cart.add(p, n);
    this.setQty(p.id, 0);
    this.snack.open(`${n} × ${p.name} added to cart`, 'OK', { duration: 2000 });
  }
}
