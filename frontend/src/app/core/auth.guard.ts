import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Role } from './auth.service';

export const authGuard: CanActivateFn = () =>
  inject(AuthService).user() ? true : inject(Router).createUrlTree(['/login']);

export const roleGuard = (role: Role): CanActivateFn => () => {
  const u = inject(AuthService).user();
  return u?.role === role ? true : inject(Router).createUrlTree(['/dashboard']);
};
