import { Routes } from '@angular/router';
import { authGuard, guestGuard, roleGuard } from './core/auth.guard';
import { LoginComponent } from './auth/login.component';
import { RegisterComponent } from './auth/register.component';
import { ShellComponent } from './layout/shell.component';
import { DashboardComponent } from './pages/dashboard.component';
import { UsersComponent } from './pages/users.component';
import { CheckoutComponent } from './pages/checkout.component';
import { OrderDetailComponent } from './pages/order-detail.component';
import { MyOrdersComponent } from './pages/my-orders.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: LoginComponent, canActivate: [guestGuard], title: 'Sign in' },
  { path: 'login', pathMatch: 'full', redirectTo: '' },
  { path: 'register', component: RegisterComponent, title: 'Create account' },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardComponent, title: 'Dashboard' },
      { path: 'orders', component: MyOrdersComponent, canActivate: [roleGuard('customer')], title: 'My orders' },
      { path: 'orders/history', component: MyOrdersComponent, canActivate: [roleGuard('customer')], data: { orderView: 'history' }, title: 'Order history' },
      { path: 'orders/:id', component: OrderDetailComponent, title: 'Order summary' },
      { path: 'users', component: UsersComponent, canActivate: [roleGuard('admin')], title: 'Users' },
      { path: 'checkout', component: CheckoutComponent, canActivate: [roleGuard('customer')], title: 'Checkout' },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
