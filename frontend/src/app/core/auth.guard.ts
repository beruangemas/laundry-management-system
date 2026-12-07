import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Role } from './auth.service';

export const authGuard: CanActivateFn = () =>
  inject(AuthService).user() ? true : inject(Router).createUrlTree(['/']);

export const guestGuard: CanActivateFn = () =>
  inject(AuthService).user() ? inject(Router).createUrlTree(['/dashboard']) : true;

export const roleGuard = (role: Role): CanActivateFn => () => {
  const u = inject(AuthService).user();
  return u?.role === role ? true : inject(Router).createUrlTree(['/dashboard']);
};
