import { Component, inject } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule, MatIconRegistry } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterLink, RouterOutlet } from '@angular/router';
import { CartService } from './cart.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, MatToolbarModule, MatButtonModule, MatIconModule, MatBadgeModule],
  template: `
    <mat-toolbar color="primary">
      <a routerLink="/" class="brand">Fresh Shop</a>
      <span class="spacer"></span>
      <a mat-button routerLink="/cart" aria-label="Cart">
        <mat-icon [matBadge]="cart.count() || null" matBadgeColor="accent" aria-hidden="false">shopping_cart</mat-icon>
        Cart
      </a>
      <a mat-icon-button routerLink="/admin" aria-label="Admin"><mat-icon>admin_panel_settings</mat-icon></a>
    </mat-toolbar>
    <main><router-outlet /></main>
  `,
  styles: `
    .brand { color: inherit; text-decoration: none; font-weight: 500; }
    .spacer { flex: 1; }
    main { max-width: 1100px; margin: 0 auto; padding: 16px; }
  `,
})
export class App {
  protected readonly cart = inject(CartService);

  constructor() {
    // index.html loads the Material Symbols font, not the legacy Material Icons font.
    inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined');
  }
}
