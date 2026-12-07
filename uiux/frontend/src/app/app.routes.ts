import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth.guard';
import { LoginComponent } from './auth/login.component';
import { RegisterComponent } from './auth/register.component';
import { ShellComponent } from './layout/shell.component';
import { DashboardComponent } from './pages/dashboard.component';
import { UsersComponent } from './pages/users.component';
import { CheckoutComponent } from './pages/checkout.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, title: 'Sign in' },
  { path: 'register', component: RegisterComponent, title: 'Create account' },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardComponent, title: 'Dashboard' },
      { path: 'users', component: UsersComponent, canActivate: [roleGuard('admin')], title: 'Users' },
      { path: 'checkout', component: CheckoutComponent, canActivate: [roleGuard('customer')], title: 'Checkout' },
    ],
  },
  { path: '**', redirectTo: 'login' },
];
