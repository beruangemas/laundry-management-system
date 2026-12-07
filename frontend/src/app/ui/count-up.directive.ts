import { Directive, ElementRef, Input, OnChanges } from '@angular/core';

// Animates a number from its previous value to the new one.
@Directive({ selector: '[countUp]', standalone: true })
export class CountUpDirective implements OnChanges {
  @Input('countUp') target = 0;
  @Input() decimals = 0;
  private shown = 0;
  private raf = 0;

  constructor(private el: ElementRef<HTMLElement>) {}

  ngOnChanges() {
    cancelAnimationFrame(this.raf);
    const from = this.shown, to = this.target;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || from === to) { this.render(to); return; }
    const start = performance.now(), dur = 800;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      this.render(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  private render(v: number) {
    this.shown = v;
    this.el.nativeElement.textContent = v.toLocaleString('en-MY', {
      minimumFractionDigits: this.decimals, maximumFractionDigits: this.decimals });
  }
}
