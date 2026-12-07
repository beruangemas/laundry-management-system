import { Component, ElementRef, HostListener, Input, forwardRef, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IconComponent } from './icon.component';

export interface Option { value: string; label: string; }

// shadcn-style Select: trigger + popover list with check mark, keyboard support.
@Component({
  selector: 'ui-select',
  standalone: true,
  imports: [IconComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true }],
  template: `
    <div class="select" [class.compact]="compact">
      <button type="button" class="select-trigger" role="combobox" aria-haspopup="listbox"
        [attr.aria-expanded]="open()" [attr.aria-invalid]="invalid" [disabled]="disabled"
        [attr.aria-label]="ariaLabel || null"
        (click)="toggle()" (keydown)="onKey($event)">
        <span class="select-value" [class.placeholder]="!selected()">{{ selected()?.label ?? placeholder }}</span>
        <app-icon name="updown" [size]="16" />
      </button>
      @if (open()) {
        <div class="select-content" role="listbox">
          @for (o of options; track o.value; let i = $index) {
            <div class="select-item" role="option" [class.active]="i === hi()" [attr.aria-selected]="o.value === value()"
              (mouseenter)="hi.set(i)" (click)="pick(o)">
              {{ o.label }}
              @if (o.value === value()) { <span class="select-check"><app-icon name="check" [size]="16" /></span> }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class SelectComponent implements ControlValueAccessor {
  @Input() options: Option[] = [];
  @Input() placeholder = 'Select…';
  @Input() ariaLabel = '';
  @Input() invalid = false;
  @Input() compact = false;
  value = signal('');
  open = signal(false);
  hi = signal(0);
  disabled = false;
  private onChange: (v: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private host: ElementRef<HTMLElement>) {}

  selected() { return this.options.find(o => o.value === this.value()); }
  writeValue(v: string) { this.value.set(v ?? ''); }
  registerOnChange(fn: (v: string) => void) { this.onChange = fn; }
  registerOnTouched(fn: () => void) { this.onTouched = fn; }
  setDisabledState(d: boolean) { this.disabled = d; }

  toggle() {
    if (this.open()) { this.open.set(false); return; }
    this.hi.set(Math.max(0, this.options.findIndex(o => o.value === this.value())));
    this.open.set(true);
  }
  pick(o: Option) {
    this.value.set(o.value); this.onChange(o.value); this.onTouched(); this.open.set(false);
  }
  onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!this.open()) { this.toggle(); return; }
      const n = this.options.length;
      this.hi.set((this.hi() + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
    } else if (e.key === 'Enter' && this.open()) {
      e.preventDefault(); this.pick(this.options[this.hi()]);
    } else if (e.key === 'Escape') { this.open.set(false); }
  }
  @HostListener('document:click', ['$event'])
  outside(e: Event) { if (!this.host.nativeElement.contains(e.target as Node)) this.open.set(false); }
}
