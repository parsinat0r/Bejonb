import type { IsoDate } from '../model';
import { addDays, formatIsoDate, gregorianParts, weekdayIso, type GregorianParts } from './gregorian';
import { hijriParts, type HijriParts } from './hijri';
import { officialHolidayTitle, isRedDay } from './holidays';
import { jalaliParts, jalaliToIso, monthLength as jalaliMonthLength, type JalaliParts } from './jalali';
import { occasionsOn, type Occasion } from './occasions';

export type CalendarSystem = 'jalali' | 'gregorian' | 'hijri';

export interface CalendarDay {
  date: IsoDate;
  jalali: JalaliParts;
  gregorian: GregorianParts;
  hijri: HijriParts;
  weekday: number;
  occasions: readonly Occasion[];
  isHoliday: boolean;
  isRedDay: boolean;
  isToday: boolean;
}

function assertValidMonth(year: number, month: number): void {
  if (!Number.isInteger(year) || year < 1 || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid calendar month: ${year}-${month}`);
  }
}

function gregorianMonthLength(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function hijriMonthStart(year: number, month: number): IsoDate {
  // Approximate Gregorian date from tabular Hijri length (354.36667 days/year, 29.53059 days/month).
  const approxDays = Math.round((year - 1) * 354.36667 + (month - 1) * 29.53059);
  const utc = new Date(Date.UTC(622, 6, 16));
  utc.setUTCDate(utc.getUTCDate() + approxDays);
  let cursor = formatIsoDate({
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  });
  const target = year * 12 + month;
  for (let i = 0; i < 40; i++) {
    const h = hijriParts(cursor);
    const current = h.year * 12 + h.month;
    if (current === target) {
      return addDays(cursor, -(h.day - 1));
    }
    cursor = addDays(cursor, current < target ? 15 : -15);
  }
  throw new RangeError(`Could not resolve Hijri month start: ${year}-${month}`);
}

function toCalendarDay(date: IsoDate, today: IsoDate): CalendarDay {
  const occasions = occasionsOn(date);
  return {
    date,
    jalali: jalaliParts(date),
    gregorian: gregorianParts(date),
    hijri: hijriParts(date),
    weekday: weekdayIso(date),
    occasions,
    isHoliday: officialHolidayTitle(date) !== null,
    isRedDay: isRedDay(date),
    isToday: date === today,
  };
}

export function monthDays(
  system: CalendarSystem,
  year: number,
  month: number,
  today: IsoDate,
): CalendarDay[] {
  assertValidMonth(year, month);

  if (system === 'jalali') {
    const start = jalaliToIso(year, month, 1);
    const length = jalaliMonthLength(year, month);
    return Array.from({ length }, (_, index) => toCalendarDay(addDays(start, index), today));
  }

  if (system === 'gregorian') {
    const start = formatIsoDate({ year, month, day: 1 });
    const length = gregorianMonthLength(year, month);
    return Array.from({ length }, (_, index) => toCalendarDay(addDays(start, index), today));
  }

  const start = hijriMonthStart(year, month);
  const days: CalendarDay[] = [];
  for (let offset = 0; offset < 31; offset++) {
    const date = addDays(start, offset);
    const h = hijriParts(date);
    if (h.year !== year || h.month !== month) break;
    days.push(toCalendarDay(date, today));
  }
  return days;
}
