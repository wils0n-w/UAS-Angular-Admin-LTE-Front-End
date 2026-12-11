import { Routes } from '@angular/router';
import { AdminComponent } from './admin/admin.component';
import { authGuard } from './auth.guard';
import { LoginComponent } from './login/login.component';
import { ShopComponent } from './shop/shop.component';

export const routes: Routes = [
  { path: '', component: ShopComponent, title: 'LautKita - Sewa & Beli Peralatan Memancing' },
  { path: 'login', component: LoginComponent, title: 'LautKita Admin - Login' },
  { path: 'admin', component: AdminComponent, canActivate: [authGuard], title: 'LautKita Admin' },
  { path: '**', redirectTo: '' }
];
