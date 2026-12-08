import { Component, ElementRef, HostListener, Input, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IconComponent } from './icon.component';

@Component({
  selector: 'app-date-picker',
  standalone: true,
  imports: [IconComponent],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DatePickerComponent), multi: true }],
  template: `
    <div class="date-picker">
      <button
        #trigger
        type="button"
        [id]="id || null"
        [class]="variant === 'icon' ? 'icon-circle date-picker-icon' : 'input date-picker-field'"
        [class.invalid]="invalid"
        [disabled]="disabled"
        [attr.aria-label]="variant === 'icon' ? ariaLabel : null"
        [attr.aria-invalid]="invalid ? 'true' : null"
        [attr.aria-haspopup]="'dialog'"
        [attr.aria-expanded]="open"
        (click)="toggle()">
        @if (variant === 'icon') {
          <app-icon name="calendar" [size]="20" />
        } @else {
          <span [class.placeholder]="!value">{{ value ? formatValue(value) : placeholder }}</span>
          <app-icon name="calendar" [size]="18" />
        }
      </button>

      @if (open) {
        <div class="calendar-popover" [class.popover-end]="variant === 'icon'" role="dialog" aria-label="Choose a date">
          <div class="calendar-header">
            <button type="button" class="calendar-nav" aria-label="Previous month" [disabled]="monthBeforeMin" (click)="changeMonth(-1)"><app-icon name="chevron-left" [size]="16" /></button>
            <div class="calendar-caption" aria-live="polite">{{ monthTitle }}</div>
            <button type="button" class="calendar-nav" aria-label="Next month" [disabled]="monthAfterMax" (click)="changeMonth(1)"><app-icon name="chevron-right" [size]="16" /></button>
          </div>
          <div class="calendar-grid calendar-weekdays" aria-hidden="true">
            @for (day of weekDays; track day) { <span>{{ day }}</span> }
          </div>
          <div class="calendar-grid calendar-days">
            @for (day of days; track $index) {
              @if (day === null) {
                <span class="calendar-blank" aria-hidden="true"></span>
              } @else {
                <button
                  type="button"
                  class="calendar-day"
                  [class.selected]="value === isoDate(day)"
                  [class.today]="today === isoDate(day)"
                  [disabled]="!isSelectable(day)"
                  [attr.aria-label]="accessibleDate(day)"
                  [attr.aria-pressed]="value === isoDate(day)"
                  (click)="select(day)">{{ day }}</button>
              }
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; min-width: 0; }
    .date-picker { position: relative; min-width: 0; }
    .date-picker-icon { width: 2.6rem; height: 2.6rem; padding: 0; }
    .date-picker-field { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 2.25rem; height: 2.25rem; padding: .25rem .75rem .25rem 1rem; text-align: left; cursor: pointer; font: 400 .875rem 'Geist', sans-serif; }
    .date-picker-field .placeholder { color: var(--muted-foreground); }
    .date-picker-field.invalid { border-color: var(--destructive); box-shadow: 0 0 0 3px color-mix(in oklab, var(--destructive) 22%, transparent); }
    .calendar-popover { position: absolute; z-index: 60; top: calc(100% + .4rem); left: 0; width: min(18rem, calc(100vw - 2rem)); padding: .75rem; border: 1px solid var(--border); border-radius: .65rem; background: var(--popover, var(--card)); color: var(--popover-foreground, var(--foreground)); box-shadow: var(--shadow-md); animation: fade-up .14s var(--ease) both; }
    .calendar-popover.popover-end { right: 0; left: auto; }
    .calendar-header { display: grid; grid-template-columns: 2rem 1fr 2rem; align-items: center; margin-bottom: .75rem; }
    .calendar-caption { text-align: center; font-size: .875rem; font-weight: 600; }
    .calendar-nav { display: grid; place-items: center; width: 2rem; height: 2rem; padding: 0; border: 1px solid transparent; border-radius: .4rem; background: transparent; color: var(--foreground); cursor: pointer; }
    .calendar-nav:hover, .calendar-day:hover:not(:disabled) { background: var(--accent); color: var(--accent-foreground, var(--foreground)); }
    .calendar-nav:disabled { opacity: .35; cursor: not-allowed; }
    .calendar-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); justify-items: center; }
    .calendar-weekdays { margin-bottom: .25rem; }
    .calendar-weekdays span { display: grid; place-items: center; width: 2.25rem; height: 2rem; color: var(--muted-foreground); font-size: .7rem; font-weight: 500; }
    .calendar-days { row-gap: .125rem; }
    .calendar-blank, .calendar-day { width: 2.25rem; height: 2.25rem; }
    .calendar-day { display: grid; place-items: center; padding: 0; border: 0; border-radius: .4rem; background: transparent; color: var(--foreground); font: 400 .8125rem 'Geist', sans-serif; cursor: pointer; transition: background-color .14s, color .14s, box-shadow .14s; }
    .calendar-day.today:not(.selected) { box-shadow: inset 0 0 0 1px var(--border); }
    .calendar-day.selected { background: var(--primary); color: var(--primary-foreground); }
    .calendar-day:disabled { color: var(--muted-foreground); opacity: .35; cursor: not-allowed; }
    .calendar-nav:focus-visible, .calendar-day:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--ring); }
    @media (prefers-reduced-motion: reduce) { .calendar-popover { animation: none; } }
  `],
})
export class DatePickerComponent implements ControlValueAccessor {
  @Input() variant: 'field' | 'icon' = 'field';
  @Input() min = '';
  @Input() max = '';
  @Input() placeholder = 'dd/mm/yyyy';
  @Input() ariaLabel = 'Choose a date';
  @Input() id = '';
  @Input() invalid = false;

  value = '';
  open = false;
  disabled = false;
  private viewedYear = new Date().getFullYear();
  private viewedMonth = new Date().getMonth();
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  readonly weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  readonly today = this.toIso(new Date());

  constructor(private element: ElementRef<HTMLElement>) {}

  get monthTitle() {
    return new Date(this.viewedYear, this.viewedMonth, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  }

  get days(): (number | null)[] {
    const firstDay = new Date(this.viewedYear, this.viewedMonth, 1).getDay();
    const count = new Date(this.viewedYear, this.viewedMonth + 1, 0).getDate();
    return [...Array<null>(firstDay).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  }

  writeValue(value: string | null): void {
    this.value = value ?? '';
    const selected = this.fromIso(this.value);
    if (selected) {
      this.viewedYear = selected.getFullYear();
      this.viewedMonth = selected.getMonth();
    }
  }
  registerOnChange(fn: (value: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.disabled = disabled; }

  get monthBeforeMin(): boolean {
    const min = this.fromIso(this.min);
    return !!min && (this.viewedYear < min.getFullYear()
      || (this.viewedYear === min.getFullYear() && this.viewedMonth <= min.getMonth()));
  }

  get monthAfterMax(): boolean {
    const max = this.fromIso(this.max);
    return !!max && (this.viewedYear > max.getFullYear()
      || (this.viewedYear === max.getFullYear() && this.viewedMonth >= max.getMonth()));
  }

  toggle(): void {
    this.open = !this.open;
    if (this.open) {
      const date = this.fromIso(this.value) ?? this.fromIso(this.min) ?? new Date();
      this.viewedYear = date.getFullYear();
      this.viewedMonth = date.getMonth();
    }
  }

  changeMonth(amount: number): void {
    const date = new Date(this.viewedYear, this.viewedMonth + amount, 1);
    this.viewedYear = date.getFullYear();
    this.viewedMonth = date.getMonth();
  }

  isoDate(day: number): string { return this.toIso(new Date(this.viewedYear, this.viewedMonth, day)); }
  isBeforeMin(day: number): boolean { return !!this.min && this.isoDate(day) < this.min; }
  isSelectable(day: number): boolean {
    const date = this.isoDate(day);
    return (!this.min || date >= this.min) && (!this.max || date <= this.max);
  }
  accessibleDate(day: number): string {
    return new Date(this.viewedYear, this.viewedMonth, day).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  formatValue(value: string): string {
    const date = this.fromIso(value);
    return date ? date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : value;
  }

  select(day: number): void {
    this.value = this.isoDate(day);
    this.onChange(this.value);
    this.onTouched();
    this.open = false;
  }

  @HostListener('document:click', ['$event'])
  closeWhenClickedOutside(event: MouseEvent): void {
    if (this.open && !this.element.nativeElement.contains(event.target as Node)) this.close();
  }

  @HostListener('document:keydown.escape')
  close(): void {
    if (this.open) {
      this.open = false;
      this.onTouched();
    }
  }

  private toIso(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private fromIso(value: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  }
}
