import { AsyncPipe, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormGroupDirective, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { imageToDataUrl } from '../image';
import { OrderStatus, Product, ShopService } from '../shop.service';

const STATUSES: OrderStatus[] = ['new', 'confirmed', 'delivered', 'cancelled'];

@Component({
  selector: 'app-admin-page',
  imports: [
    AsyncPipe,
    CurrencyPipe,
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTabsModule,
  ],
  template: `
    @if (shop.user$ | async; as user) {
      <div class="bar">
        <span>Signed in as {{ user.email }}</span>
        <button mat-button (click)="shop.logout()">Sign out</button>
      </div>

      <mat-tab-group>
        <mat-tab label="Orders">
          <mat-button-toggle-group [formControl]="statusFilter" aria-label="Filter orders by status" class="filter">
            <mat-button-toggle value="all">All</mat-button-toggle>
            @for (s of statuses; track s) {
              <mat-button-toggle [value]="s">{{ s }}</mat-button-toggle>
            }
          </mat-button-toggle-group>

          @if (orders$ | async; as orders) {
            @if (orders === 'denied') {
              <p class="msg">This account is not allowed to see orders. Check the admin email in firestore.rules.</p>
            } @else {
              @for (o of orders; track o.id) {
                <mat-expansion-panel>
                  <mat-expansion-panel-header>
                    <mat-panel-title>{{ o.customerName }} · {{ o.total | currency }}</mat-panel-title>
                    <mat-panel-description>
                      {{ o.status }} · {{ o.createdAt?.toDate() | date: 'medium' }}
                    </mat-panel-description>
                  </mat-expansion-panel-header>
                  <p><strong>Phone:</strong> <a [href]="'tel:' + o.phone">{{ o.phone }}</a></p>
                  <p><strong>Address:</strong> {{ o.address }}</p>
                  @if (o.note) { <p><strong>Note:</strong> {{ o.note }}</p> }
                  <ul>
                    @for (i of o.items; track i.productId) {
                      <li>{{ i.qty }} × {{ i.name }} ({{ i.price | currency }} / {{ i.unit }})</li>
                    }
                  </ul>
                  <mat-form-field appearance="outline">
                    <mat-label>Status</mat-label>
                    <mat-select [value]="o.status" (selectionChange)="setStatus(o.id, $event.value)">
                      @for (s of statuses; track s) {
                        <mat-option [value]="s">{{ s }}</mat-option>
                      }
                    </mat-select>
                  </mat-form-field>
                </mat-expansion-panel>
              } @empty {
                <p class="msg">No orders.</p>
              }
            }
          }
        </mat-tab>

        <mat-tab label="Products">
          <mat-card appearance="outlined" class="editor" (paste)="onPaste($event)">
            <mat-card-header>
              <mat-card-title>{{ editingId() ? 'Edit product' : 'Add product' }}</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <form [formGroup]="productForm" #pf="ngForm" (ngSubmit)="saveProduct(pf)">
                <mat-form-field appearance="outline">
                  <mat-label>Name</mat-label>
                  <input matInput formControlName="name" />
                  <mat-error>Name is required</mat-error>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Description / specifications</mat-label>
                  <textarea matInput formControlName="description" rows="3"></textarea>
                </mat-form-field>
                <div class="pair">
                  <mat-form-field appearance="outline">
                    <mat-label>Price</mat-label>
                    <input matInput type="number" min="0" step="0.01" formControlName="price" />
                    <mat-error>Enter a price of 0 or more</mat-error>
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>Unit (kg, packet, dozen…)</mat-label>
                    <input matInput formControlName="unit" />
                    <mat-error>Unit is required</mat-error>
                  </mat-form-field>
                </div>
                <div class="image-field">
                  <span class="label">Image (optional)</span>
                  @if (productForm.controls.imageUrl.value; as src) {
                    <img [src]="src" alt="Product image preview" class="preview" />
                  }
                  <div class="image-actions">
                    <button mat-stroked-button type="button" (click)="fileInput.click()" [disabled]="imageBusy()">
                      <mat-icon>upload</mat-icon> Upload image
                    </button>
                    <input #fileInput type="file" accept="image/*" hidden (change)="onFile(fileInput)" />
                    @if (productForm.controls.imageUrl.value) {
                      <button mat-button type="button" (click)="setImage('')">Remove image</button>
                    }
                  </div>
                  <div class="paste-zone" tabindex="0" role="note">
                    {{ imageBusy() ? 'Processing image…' : 'Or click here and press Ctrl+V to paste a copied image' }}
                  </div>
                </div>
                <mat-slide-toggle formControlName="available">Show in shop</mat-slide-toggle>
                <div class="actions">
                  <button mat-flat-button type="submit" [disabled]="saving()">Save</button>
                  @if (editingId()) {
                    <button mat-button type="button" (click)="resetProductForm(pf)">Cancel</button>
                  }
                </div>
              </form>
            </mat-card-content>
          </mat-card>

          @for (p of products$ | async; track p.id) {
            <div class="product-row">
              <span class="name">{{ p.name }} <small>{{ p.price | currency }} / {{ p.unit }}</small></span>
              <mat-slide-toggle
                [checked]="p.available"
                (change)="shop.updateProduct(p.id, { available: $event.checked })"
                [aria-label]="'Show ' + p.name + ' in shop'"
              />
              <button mat-button (click)="edit(p)">Edit</button>
            </div>
          } @empty {
            <p class="msg">No products yet. Add your first one above.</p>
          }
        </mat-tab>
      </mat-tab-group>
    } @else {
      <mat-card appearance="outlined" class="login">
        <mat-card-header><mat-card-title>Admin sign in</mat-card-title></mat-card-header>
        <mat-card-content>
          <form [formGroup]="loginForm" (ngSubmit)="login()">
            <mat-form-field appearance="outline">
              <mat-label>Email</mat-label>
              <input matInput type="email" formControlName="email" autocomplete="username" />
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Password</mat-label>
              <input matInput type="password" formControlName="password" autocomplete="current-password" />
            </mat-form-field>
            <button mat-flat-button type="submit" [disabled]="loginForm.invalid">Sign in</button>
          </form>
        </mat-card-content>
      </mat-card>
    }
  `,
  styles: `
    form { display: flex; flex-direction: column; }
    .pair { display: flex; gap: 12px; }
    .pair mat-form-field { flex: 1; }
    .actions { display: flex; gap: 8px; margin-top: 16px; }
    .bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .filter { margin: 16px 0; }
    .editor { margin: 16px 0; }
    .image-field { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
    .image-field .label { color: var(--mat-sys-on-surface-variant); }
    .image-actions { display: flex; gap: 8px; align-items: center; }
    .preview { max-width: 240px; max-height: 180px; object-fit: contain; border-radius: 8px; align-self: flex-start; }
    .paste-zone { border: 2px dashed var(--mat-sys-outline-variant); border-radius: 8px; padding: 16px; text-align: center; cursor: text; }
    .paste-zone:focus { outline: none; border-color: var(--mat-sys-primary); background: var(--mat-sys-surface-container); }
    .login { max-width: 400px; margin: 48px auto; }
    .product-row { display: flex; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--mat-sys-outline-variant); }
    .name { flex: 1; }
    .msg { text-align: center; margin-top: 32px; }
  `,
})
export class AdminPage {
  protected readonly shop = inject(ShopService);
  private readonly snack = inject(MatSnackBar);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly statuses = STATUSES;
  protected readonly editingId = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly products$ = this.shop.products$;

  protected readonly statusFilter = this.fb.control<OrderStatus | 'all'>('all');

  protected readonly orders$ = this.shop.user$.pipe(
    switchMap((user) =>
      user
        ? combineLatest([
            this.shop.orders$(),
            this.statusFilter.valueChanges.pipe(startWith(this.statusFilter.value)),
          ]).pipe(
            map(([orders, s]) => (s === 'all' ? orders : orders.filter((o) => o.status === s))),
            catchError(() => of('denied' as const)),
          )
        : of([]),
    ),
  );

  protected readonly loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected readonly productForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', Validators.maxLength(1000)],
    price: [0, [Validators.required, Validators.min(0)]],
    unit: ['kg', [Validators.required, Validators.maxLength(30)]],
    imageUrl: [''],
    available: [true],
  });

  protected readonly imageBusy = signal(false);

  onFile(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ''; // lets the same file be picked again after "Remove image"
    if (file) this.loadImage(file);
  }

  onPaste(e: ClipboardEvent) {
    const item = [...(e.clipboardData?.items ?? [])].find((i) => i.kind === 'file' && i.type.startsWith('image/'));
    const file = item?.getAsFile();
    if (!file) return; // plain text paste into a field keeps working
    e.preventDefault();
    this.loadImage(file);
  }

  setImage(dataUrl: string) {
    this.productForm.controls.imageUrl.setValue(dataUrl);
    this.productForm.markAsDirty();
  }

  private async loadImage(file: Blob) {
    this.imageBusy.set(true);
    try {
      this.setImage(await imageToDataUrl(file));
    } catch {
      this.snack.open('Could not use that image. Try a JPG or PNG.', 'OK', { duration: 4000 });
    } finally {
      this.imageBusy.set(false);
    }
  }

  async login() {
    const { email, password } = this.loginForm.getRawValue();
    try {
      await this.shop.login(email, password);
      this.loginForm.reset();
    } catch {
      this.snack.open('Wrong email or password', 'OK', { duration: 4000 });
    }
  }

  edit(p: Product) {
    this.editingId.set(p.id);
    const { id, ...values } = p;
    this.productForm.setValue({ ...this.productForm.getRawValue(), ...values });
  }

  resetProductForm(f: FormGroupDirective) {
    this.editingId.set(null);
    f.resetForm();
  }

  async saveProduct(f: FormGroupDirective) {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const v = this.productForm.getRawValue();
    const product = { ...v, name: v.name.trim(), unit: v.unit.trim(), price: Number(v.price) };
    try {
      const id = this.editingId();
      if (id) await this.shop.updateProduct(id, product);
      else await this.shop.addProduct(product);
      this.snack.open('Product saved', 'OK', { duration: 2000 });
      this.resetProductForm(f);
    } catch {
      this.snack.open('Could not save. Are you signed in as the admin?', 'OK', { duration: 5000 });
    } finally {
      this.saving.set(false);
    }
  }

  async setStatus(id: string, status: OrderStatus) {
    try {
      await this.shop.setOrderStatus(id, status);
    } catch {
      this.snack.open('Could not update the order status', 'OK', { duration: 4000 });
    }
  }
}
