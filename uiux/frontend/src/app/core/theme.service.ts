import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly dark = signal(false);

  constructor() {
    let saved: string | null = null;
    try { saved = localStorage.getItem('theme'); } catch {}
    this.set(saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  }
  toggle() { this.set(!this.dark()); }
  private set(dark: boolean) {
    this.dark.set(dark);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
  }
}
