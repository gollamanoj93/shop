import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/shop-page').then((m) => m.ShopPage), title: 'Shop' },
  { path: 'cart', loadComponent: () => import('./pages/cart-page').then((m) => m.CartPage), title: 'Your cart' },
  { path: 'admin', loadComponent: () => import('./pages/admin-page').then((m) => m.AdminPage), title: 'Admin' },
  { path: '**', redirectTo: '' },
];
