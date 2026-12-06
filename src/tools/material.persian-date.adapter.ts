import { DateAdapter } from '@angular/material/core';
import jalaliMoment from 'moment-jalaali';

// تنظیمات locale فارسی
jalaliMoment.loadPersian({ dialect: 'persian-modern' });

export const PERSIAN_DATE_FORMATS = {
  parse: {
    dateInput: 'jYYYY/jMM/jDD',
  },
  display: {
    dateInput: 'jYYYY/jMM/jDD',
    monthYearLabel: 'jMMMM jYYYY',
    dateA11yLabel: 'jYYYY/jMM/jDD',
    monthYearA11yLabel: 'jMMMM jYYYY',
  },
};
export class MaterialPersianDateAdapter extends DateAdapter<jalaliMoment.Moment> {
  constructor() {
    super();
    super.setLocale('fa');
  }

  getYear(date: jalaliMoment.Moment): number {
    return date.jYear();
  }

  getMonth(date: jalaliMoment.Moment): number {
    return date.jMonth();
  }

  getDate(date: jalaliMoment.Moment): number {
    return date.jDate();
  }

  getDayOfWeek(date: jalaliMoment.Moment): number {
    return date.day();
  }

  getMonthNames(style: 'long' | 'short' | 'narrow'): string[] {
    switch (style) {
      case 'long':
        return [
          'فروردین', 'اردیبهشت', 'خرداد',
          'تیر', 'مرداد', 'شهریور',
          'مهر', 'آبان', 'آذر',
          'دی', 'بهمن', 'اسفند'
        ];
      case 'short':
        return [
          'فروردین', 'اردیبهشت', 'خرداد',
          'تیر', 'مرداد', 'شهریور',
          'مهر', 'آبان', 'آذر',
          'دی', 'بهمن', 'اسفند'
        ];
      case 'narrow':
        return ['ف', 'ا', 'خ', 'ت', 'م', 'ش', 'م', 'آ', 'آ', 'د', 'ب', 'ا'];
    }
  }

  getDateNames(): string[] {
    return Array(31).fill(0).map((_, i) => String(i + 1));
  }

  getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[] {
    switch (style) {
      case 'long':
        return ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
      case 'short':
        return ['یک', 'دو', 'سه', 'چهار', 'پنج', 'جمعه', 'شنبه'];
      case 'narrow':
        return ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];
    }
  }

  getYearName(date: jalaliMoment.Moment): string {
    return date.jYear().toString();
  }

  getFirstDayOfWeek(): number {
    return 6; // شروع هفته از شنبه
  }

  getNumDaysInMonth(date: jalaliMoment.Moment): number {
    return date.clone().jDate(1).add(1, 'jMonth').subtract(1, 'day').jDate();
  }

  clone(date: jalaliMoment.Moment): jalaliMoment.Moment {
    return date.clone().locale('fa');
  }
 createDate(year: number, month: number, date: number): jalaliMoment.Moment {
    if (month < 0 || month > 11) {
      throw new Error(`Invalid month index "${month}". Month index has to be between 0 and 11.`);
    }

    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(date) || date < 1 || date > 31) {
      throw new Error('Invalid Persian calendar date.');
    }
    // A calendar day is local, not an instant at UTC midnight.
    // Parse the requested components together and reject overflow (e.g. non-leap Esfand 30).
    const result = jalaliMoment(
      String(year).padStart(4, '0') + '/' + (month + 1) + '/' + date,
      'jYYYY/jM/jD', 'en', true
    ).startOf('day').locale('fa');
    if (!result.isValid() || result.jYear() !== year || result.jMonth() !== month || result.jDate() !== date) {
      throw new Error('Invalid Persian calendar date.');
    }
    return result;
  }

  today(): jalaliMoment.Moment {
    // تاریخ امروز با زمان محلی و بدون در نظر گرفتن ساعت
    return jalaliMoment().locale('fa').startOf('day');
  }

  parse(value: any, parseFormat: string | string[]): jalaliMoment.Moment | null {
    if (!value) return null;

    let date: jalaliMoment.Moment;
    
    if (typeof value === 'string') {
      const normalized = value.replace(/[۰-۹]/g, ch => String(ch.charCodeAt(0) - 1776))
        .replace(/[٠-٩]/g, ch => String(ch.charCodeAt(0) - 1632));
      // moment-jalaali can normalize an overflowing Persian day even in strict mode.
      // Compare the original input with the resulting calendar date in the same format.
      // Try each accepted format independently so an invalid normalization cannot win.
      const formats = Array.isArray(parseFormat) ? parseFormat : [parseFormat];
      for (const format of formats) {
        const candidate = jalaliMoment(normalized, format, 'en', true).startOf('day');
        if (candidate.isValid() && candidate.format(format) === normalized) {
          return candidate.locale('fa');
        }
      }
      return null;
    } else if (jalaliMoment.isMoment(value)) {
      date = value.clone().startOf('day');
    } else if (value instanceof Date) {
      date = jalaliMoment(value).startOf('day');
    } else {
      return null;
    }

    return date.isValid() ? date.locale('fa') : null;
  }

  format(date: jalaliMoment.Moment, displayFormat: string): string {
    if (!this.isValid(date)) {
      throw Error('MaterialPersianDateAdapter: Cannot format invalid date.');
    }
    return date.format(displayFormat);
  }

  addCalendarYears(date: jalaliMoment.Moment, years: number): jalaliMoment.Moment {
    return date.clone().add(years, 'jYear');
  }

  addCalendarMonths(date: jalaliMoment.Moment, months: number): jalaliMoment.Moment {
    return date.clone().add(months, 'jMonth');
  }

  addCalendarDays(date: jalaliMoment.Moment, days: number): jalaliMoment.Moment {
    return date.clone().add(days, 'day');
  }

  toIso8601(date: jalaliMoment.Moment): string {
    return date.toISOString();
  }

  isDateInstance(obj: any): boolean {
    return jalaliMoment.isMoment(obj);
  }

  isValid(date: jalaliMoment.Moment): boolean {
    return date.isValid();
  }

  invalid(): jalaliMoment.Moment {
    return jalaliMoment.invalid();
  }

  override deserialize(value: any): jalaliMoment.Moment | null {
    let date;
    if (value instanceof Date) {
      date = jalaliMoment(value);
    } else if (typeof value === 'string') {
      if (!value) return null;
      date = jalaliMoment(value).locale('fa');
    }
    return date && this.isValid(date) ? date : super.deserialize(value);
  }
}