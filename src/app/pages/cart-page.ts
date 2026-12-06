import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { CartService, MAX_QTY } from '../cart.service';
import { ShopService } from '../shop.service';

@Component({
  selector: 'app-cart-page',
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
  ],
  template: `
    @if (placedId(); as id) {
      <mat-card appearance="outlined" class="done">
        <mat-card-content>
          <h2>Thank you! Your order was sent.</h2>
          <p>Order number: <strong>{{ id }}</strong></p>
          <p>We will contact you on your phone number to confirm it.</p>
          <a mat-flat-button routerLink="/">Continue shopping</a>
        </mat-card-content>
      </mat-card>
    } @else if (cart.items().length === 0) {
      <p class="msg">Your cart is empty. <a routerLink="/">Browse products</a></p>
    } @else {
      <h2>Your cart</h2>
      <mat-list>
        @for (i of cart.items(); track i.productId) {
          <mat-list-item>
            <div class="row">
              <span class="name">{{ i.name }}<br /><small>{{ i.price | currency }} / {{ i.unit }}</small></span>
              <input
                class="qty"
                type="number"
                min="1"
                [max]="max"
                [value]="i.qty"
                (change)="cart.setQty(i.productId, $any($event.target).valueAsNumber)"
                [attr.aria-label]="'Quantity of ' + i.name"
              />
              <span class="line">{{ i.price * i.qty | currency }}</span>
              <button mat-icon-button (click)="cart.remove(i.productId)" [attr.aria-label]="'Remove ' + i.name">
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          </mat-list-item>
        }
      </mat-list>
      <p class="total">Total: <strong>{{ cart.total() | currency }}</strong></p>

      <h2>Your details</h2>
      <form [formGroup]="form" (ngSubmit)="send()">
        <mat-form-field appearance="outline">
          <mat-label>Name</mat-label>
          <input matInput formControlName="customerName" autocomplete="name" />
          @if (form.controls.customerName.hasError('required')) { <mat-error>Name is required</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Phone</mat-label>
          <input matInput formControlName="phone" type="tel" autocomplete="tel" />
          @if (form.controls.phone.hasError('required')) { <mat-error>Phone is required</mat-error> }
          @if (form.controls.phone.hasError('pattern')) { <mat-error>Enter a valid phone number</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Delivery address</mat-label>
          <textarea matInput formControlName="address" rows="3" autocomplete="street-address"></textarea>
          @if (form.controls.address.hasError('required')) { <mat-error>Address is required</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Note (optional)</mat-label>
          <textarea matInput formControlName="note" rows="2"></textarea>
        </mat-form-field>
        <button mat-flat-button type="submit" [disabled]="sending()">
          {{ sending() ? 'Sending…' : 'Send order' }}
        </button>
      </form>
    }
  `,
  styles: `
    .row { display: flex; align-items: center; gap: 12px; width: 100%; }
    .name { flex: 1; }
    .qty { width: 64px; padding: 6px; font: inherit; }
    .line { width: 90px; text-align: right; }
    .total { text-align: right; font-size: 1.2em; }
    form { display: flex; flex-direction: column; max-width: 480px; }
    .msg { text-align: center; margin-top: 48px; }
    .done { max-width: 480px; margin: 32px auto; text-align: center; }
    mat-list-item { height: auto !important; padding: 8px 0; }
  `,
})
export class CartPage {
  protected readonly cart = inject(CartService);
  protected readonly max = MAX_QTY;
  private readonly shop = inject(ShopService);
  private readonly snack = inject(MatSnackBar);

  protected readonly sending = signal(false);
  protected readonly placedId = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({
    customerName: ['', [Validators.required, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9 ()-]{7,20}$/)]],
    address: ['', [Validators.required, Validators.maxLength(500)]],
    note: ['', Validators.maxLength(500)],
  });

  async send() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    try {
      const v = this.form.getRawValue();
      const ref = await this.shop.placeOrder({
        customerName: v.customerName.trim(),
        phone: v.phone.trim(),
        address: v.address.trim(),
        note: v.note.trim(),
        items: this.cart.items(),
        total: this.cart.total(),
      });
      this.cart.clear();
      this.form.reset();
      this.placedId.set(ref.id);
    } catch {
      // Cart and form are kept so the customer can retry without retyping.
      this.snack.open('Could not send the order. Please try again.', 'OK', { duration: 5000 });
    } finally {
      this.sending.set(false);
    }
  }
}
