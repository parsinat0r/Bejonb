import type { IsoDate } from '../model';
import { toPersianDigits } from '../text/digits';
import { formatIsoDate, gregorianParts } from './gregorian';

export interface JalaliParts {
  year: number;
  month: number;
  day: number;
}

const MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];
const GREGORIAN_MONTH_OFFSETS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const LEAP_BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
  2192, 2262, 2324, 2394, 2456, 3178];

// The date conversion and Esfand leap rule follow JalaliDate.kt at 2b6c62a.
function isLeapYear(year: number): boolean {
  let previousBreak = -61;
  let jump = 0;
  for (const nextBreak of LEAP_BREAKS.slice(1)) {
    jump = nextBreak - previousBreak;
    if (year < nextBreak) break;
    previousBreak = nextBreak;
  }
  let yearsSinceBreak = year - previousBreak;
  if (jump - yearsSinceBreak < 6) {
    yearsSinceBreak += Math.trunc((jump + 4) / 33) * 33 - jump;
  }
  return (((yearsSinceBreak + 1) % 33) - 1) % 4 === 0;
}

export function monthLength(year: number, month: number): number {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError('Invalid Jalali month');
  }
  if (month <= 6) return 31;
  if (month < 12) return 30;
  return isLeapYear(year) ? 30 : 29;
}

export function jalaliParts(iso: IsoDate): JalaliParts {
  const { year, month, day } = gregorianParts(iso);
  const leapBase = month > 2 ? year + 1 : year;
  let days = 355666 + 365 * year + Math.trunc((leapBase + 3) / 4) -
    Math.trunc((leapBase + 99) / 100) + Math.trunc((leapBase + 399) / 400) +
    day + GREGORIAN_MONTH_OFFSETS[month - 1]!;
  let jalaliYear = -1595 + 33 * Math.trunc(days / 12053);
  days %= 12053;
  jalaliYear += 4 * Math.trunc(days / 1461);
  days %= 1461;
  if (days > 365) {
    jalaliYear += Math.trunc((days - 1) / 365);
    days = (days - 1) % 365;
  }
  if (days < 186) {
    return { year: jalaliYear, month: 1 + Math.trunc(days / 31), day: 1 + days % 31 };
  }
  return { year: jalaliYear, month: 7 + Math.trunc((days - 186) / 30), day: 1 + (days - 186) % 30 };
}

export function jalaliToIso(year: number, month: number, day: number): IsoDate {
  if (!Number.isInteger(day) || day < 1 || day > monthLength(year, month)) {
    throw new RangeError('Invalid Jalali day');
  }
  const baseYear = year + 1595;
  let days = -355668 + 365 * baseYear + Math.trunc(baseYear / 33) * 8 +
    Math.trunc((baseYear % 33 + 3) / 4) + day + (month < 7 ? (month - 1) * 31 : (month - 7) * 30 + 186);
  let gregorianYear = 400 * Math.trunc(days / 146097);
  days %= 146097;
  if (days > 36524) {
    days--;
    gregorianYear += 100 * Math.trunc(days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gregorianYear += 4 * Math.trunc(days / 1461);
  days %= 1461;
  if (days > 365) {
    gregorianYear += Math.trunc((days - 1) / 365);
    days = (days - 1) % 365;
  }

  // At this point days is a zero-based ordinal within the Gregorian year.
  const utc = new Date(0);
  utc.setUTCFullYear(gregorianYear, 0, days + 1);
  return formatIsoDate({
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  });
}

export function formatJalali(iso: IsoDate, style: 'long' | 'short' | 'numeric'): string {
  const { year, month, day } = jalaliParts(iso);
  if (style === 'numeric') {
    return toPersianDigits(`${String(year).padStart(4, '0')}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`);
  }
  const short = `${day} ${MONTHS[month - 1]}`;
  return toPersianDigits(style === 'short' ? short : `${short} ${year}`);
}
