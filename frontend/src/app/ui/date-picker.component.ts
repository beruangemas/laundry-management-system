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
            <div class="calendar-caption" aria-live="polite">
              <span class="calendar-select-wrap calendar-month">
                <button type="button" class="calendar-select" aria-label="Select month" [attr.aria-expanded]="monthMenuOpen" (click)="toggleMonthMenu()">
                  {{ currentMonthLabel }} <app-icon name="chevron-down" [size]="14" />
                </button>
                @if (monthMenuOpen) {
                  <div class="calendar-select-menu month-menu" role="listbox" aria-label="Months">
                    @for (month of availableMonths; track month.value) {
                      <button type="button" class="calendar-select-option" role="option" [class.current]="viewedMonth === month.value" [attr.aria-selected]="viewedMonth === month.value" (click)="selectMonth(month.value)">{{ month.label }}</button>
                    }
                  </div>
                }
              </span>
              <span class="calendar-select-wrap calendar-year">
                <button type="button" class="calendar-select" aria-label="Select year" [attr.aria-expanded]="yearMenuOpen" (click)="toggleYearMenu()">
                  {{ viewedYear }} <app-icon name="chevron-down" [size]="14" />
                </button>
                @if (yearMenuOpen) {
                  <div class="calendar-select-menu year-menu" role="listbox" aria-label="Years">
                    @for (year of availableYears; track year) {
                      <button type="button" class="calendar-select-option" role="option" [class.current]="viewedYear === year" [attr.aria-selected]="viewedYear === year" (click)="selectYear(year)">{{ year }}</button>
                    }
                  </div>
                }
              </span>
            </div>
            <button type="button" class="calendar-nav" aria-label="Next month" [disabled]="monthAfterMax" (click)="changeMonth(1)"><app-icon name="chevron-right" [size]="16" /></button>
          </div>
          <div class="calendar-grid calendar-weekdays" aria-hidden="true">
            @for (day of weekDays; track day) { <span>{{ day }}</span> }
          </div>
          <div class="calendar-grid calendar-days">
            @for (day of days; track $index) {
              <button
                type="button"
                class="calendar-day"
                [class.outside-month]="day.getMonth() !== viewedMonth"
                [class.selected]="value === dayIso(day)"
                [class.today]="today === dayIso(day)"
                [disabled]="!isSelectable(day)"
                [attr.aria-label]="accessibleDate(day)"
                [attr.aria-pressed]="value === dayIso(day)"
                (click)="select(day)">{{ day.getDate() }}</button>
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
    .calendar-caption { display: flex; justify-content: center; gap: .15rem; }
    .calendar-select-wrap { position: relative; display: inline-flex; align-items: center; height: 2rem; border-radius: .4rem; }
    .calendar-month { width: 4.7rem; }
    .calendar-year { width: 5rem; }
    .calendar-select { display: inline-flex; align-items: center; justify-content: center; gap: .25rem; width: 100%; height: 2rem; padding: 0 .25rem; border: 1px solid transparent; border-radius: .4rem; background: transparent; color: var(--foreground); font: 500 .875rem 'Geist', sans-serif; cursor: pointer; }
    .calendar-select:hover, .calendar-select:focus-visible, .calendar-select[aria-expanded="true"] { background: var(--accent); outline: none; }
    .calendar-select:focus-visible { box-shadow: 0 0 0 2px var(--ring); }
    .calendar-select-menu { position: absolute; z-index: 80; top: calc(100% + .25rem); display: grid; max-height: 13rem; overflow-y: auto; overscroll-behavior: contain; padding: .25rem; border: 1px solid var(--border); border-radius: .55rem; background: var(--popover, var(--card)); color: var(--popover-foreground, var(--foreground)); box-shadow: var(--shadow-md); }
    .month-menu { left: 0; width: 7.5rem; }
    .year-menu { right: 0; width: 5.5rem; }
    .calendar-select-option { display: flex; align-items: center; min-height: 1.9rem; padding: 0 .5rem; border: 0; border-radius: .35rem; background: transparent; color: inherit; font: 400 .875rem 'Geist', sans-serif; text-align: left; cursor: pointer; }
    .calendar-select-option:hover, .calendar-select-option.current { background: var(--accent); }
    .calendar-nav { display: grid; place-items: center; width: 2rem; height: 2rem; padding: 0; border: 1px solid transparent; border-radius: .4rem; background: transparent; color: var(--foreground); cursor: pointer; }
    .calendar-nav:hover, .calendar-day:hover:not(:disabled) { background: var(--accent); color: var(--accent-foreground, var(--foreground)); }
    .calendar-nav:disabled { opacity: .35; cursor: not-allowed; }
    .calendar-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); justify-items: center; }
    .calendar-weekdays { margin-bottom: .25rem; }
    .calendar-weekdays span { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; color: var(--muted-foreground); font-size: .8125rem; font-weight: 400; }
    .calendar-days { row-gap: .1rem; }
    .calendar-day { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; padding: 0; border: 0; border-radius: .5rem; background: transparent; color: var(--foreground); font: 400 .875rem 'Geist', sans-serif; cursor: pointer; transition: background-color .14s, color .14s, box-shadow .14s; }
    .calendar-day.today:not(.selected) { box-shadow: inset 0 0 0 1px var(--border); }
    .calendar-day.selected { background: var(--accent); color: var(--accent-foreground, var(--foreground)); }
    .calendar-day.outside-month { color: var(--muted-foreground); }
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
  monthMenuOpen = false;
  yearMenuOpen = false;
  viewedYear = new Date().getFullYear();
  viewedMonth = new Date().getMonth();
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  readonly weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
  readonly today = this.toIso(new Date());

  constructor(private element: ElementRef<HTMLElement>) {}

  get currentMonthLabel(): string {
    return new Date(2000, this.viewedMonth, 1).toLocaleDateString('en-GB', { month: 'short' });
  }

  get days(): Date[] {
    const first = new Date(this.viewedYear, this.viewedMonth, 1);
    const start = new Date(this.viewedYear, this.viewedMonth, 1 - first.getDay());
    const count = new Date(this.viewedYear, this.viewedMonth + 1, 0).getDate();
    const cellCount = Math.ceil((first.getDay() + count) / 7) * 7;
    return Array.from({ length: cellCount }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
  }

  get availableYears(): number[] {
    const min = this.fromIso(this.min);
    const max = this.fromIso(this.max);
    const first = min?.getFullYear() ?? 1900;
    const last = max?.getFullYear() ?? new Date().getFullYear() + 20;
    return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index);
  }

  get availableMonths(): { value: number; label: string }[] {
    return Array.from({ length: 12 }, (_, value) => ({
      value,
      label: new Date(2000, value, 1).toLocaleDateString('en-GB', { month: 'short' }),
    })).filter(({ value }) => {
      const first = this.fromIso(this.min);
      const last = this.fromIso(this.max);
      return (!first || this.viewedYear > first.getFullYear() || value >= first.getMonth())
        && (!last || this.viewedYear < last.getFullYear() || value <= last.getMonth());
    });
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
    this.monthMenuOpen = false;
    this.yearMenuOpen = false;
    if (this.open) {
      let date = this.fromIso(this.value) ?? new Date();
      if (this.min && this.toIso(date) < this.min) date = this.fromIso(this.min) ?? date;
      if (this.max && this.toIso(date) > this.max) date = this.fromIso(this.max) ?? date;
      this.viewedYear = date.getFullYear();
      this.viewedMonth = date.getMonth();
    }
  }

  changeMonth(amount: number): void {
    const date = new Date(this.viewedYear, this.viewedMonth + amount, 1);
    this.viewedYear = date.getFullYear();
    this.viewedMonth = date.getMonth();
  }

  toggleMonthMenu(): void {
    this.monthMenuOpen = !this.monthMenuOpen;
    this.yearMenuOpen = false;
  }

  toggleYearMenu(): void {
    this.yearMenuOpen = !this.yearMenuOpen;
    this.monthMenuOpen = false;
    if (this.yearMenuOpen) {
      setTimeout(() => this.element.nativeElement.querySelector('.year-menu .current')?.scrollIntoView({ block: 'nearest' }));
    }
  }

  selectMonth(month: number): void {
    this.viewedMonth = month;
    this.monthMenuOpen = false;
  }

  selectYear(year: number): void {
    this.viewedYear = year;
    if (!this.availableMonths.some(month => month.value === this.viewedMonth)) {
      this.viewedMonth = this.availableMonths[0]?.value ?? 0;
    }
    this.yearMenuOpen = false;
  }

  dayIso(day: Date): string { return this.toIso(day); }
  isSelectable(day: Date): boolean {
    const date = this.dayIso(day);
    return (!this.min || date >= this.min) && (!this.max || date <= this.max);
  }
  accessibleDate(day: Date): string {
    return day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  formatValue(value: string): string {
    const date = this.fromIso(value);
    return date ? date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : value;
  }

  select(day: Date): void {
    this.value = this.dayIso(day);
    this.viewedYear = day.getFullYear();
    this.viewedMonth = day.getMonth();
    this.monthMenuOpen = false;
    this.yearMenuOpen = false;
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
      this.monthMenuOpen = false;
      this.yearMenuOpen = false;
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
