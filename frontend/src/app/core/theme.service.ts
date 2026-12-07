import { Injectable, signal } from '@angular/core';

const THEME_STORAGE_KEY = 'laundry-theme-v2';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly dark = signal(false);
  private transitionTimer?: number;

  constructor() {
    let saved: string | null = null;
    try { saved = localStorage.getItem(THEME_STORAGE_KEY); } catch {}
    this.apply(saved === 'dark');
  }

  toggle(event?: Event) {
    const root = document.documentElement;
    const nextThemeIsDark = !this.dark();
    const target = event?.currentTarget;
    const bounds = target instanceof Element ? target.getBoundingClientRect() : null;
    const originX = bounds ? bounds.left + bounds.width / 2 : window.innerWidth / 2;
    const originY = bounds ? bounds.top + bounds.height / 2 : window.innerHeight / 2;
    root.style.setProperty('--theme-origin-x', `${originX}px`);
    root.style.setProperty('--theme-origin-y', `${originY}px`);

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !prefersReducedMotion) {
      const transition = document.startViewTransition(() => this.apply(nextThemeIsDark, true));
      void transition.finished.catch(() => undefined);
      return;
    }

    root.classList.add('theme-transitioning');
    this.apply(nextThemeIsDark, true);

    window.clearTimeout(this.transitionTimer);
    this.transitionTimer = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 360);
  }

  private apply(dark: boolean, persist = false) {
    this.dark.set(dark);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    if (persist) {
      try { localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light'); } catch {}
    }
  }
}
