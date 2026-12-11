import { Routes } from '@angular/router';
import { AdminComponent } from './admin/admin.component';
import { ShopComponent } from './shop/shop.component';

export const routes: Routes = [
  { path: '', component: ShopComponent, title: 'LautKita - Sewa & Beli Peralatan Memancing' },
  { path: 'admin', component: AdminComponent, title: 'LautKita Admin' },
  { path: '**', redirectTo: '' }
];
