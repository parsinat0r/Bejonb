import type { IsoDate } from '../model';
import { toPersianDigits } from '../text/digits';

export interface GregorianParts {
  year: number;
  month: number;
  day: number;
}

type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const DAY_MS = 86_400_000;
const MONTHS_FA = [
  'ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن',
  'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر',
];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dateAtUtc({ year, month, day }: GregorianParts): Date {
  const utc = new Date(0);
  // Date.UTC interprets years 0–99 as 1900–1999.
  utc.setUTCFullYear(year, month - 1, day);
  return utc;
}

function utcParts(utc: Date): GregorianParts {
  return { year: utc.getUTCFullYear(), month: utc.getUTCMonth() + 1, day: utc.getUTCDate() };
}

function parseIsoDate(iso: IsoDate): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;

  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  const day = Number(iso.slice(8, 10));
  const utc = dateAtUtc({ year, month, day });
  if (year < 1 || utc.getUTCFullYear() !== year || utc.getUTCMonth() + 1 !== month ||
      utc.getUTCDate() !== day) {
    return null;
  }
  return utc;
}

export function isIsoDate(value: unknown): value is IsoDate {
  return typeof value === 'string' && parseIsoDate(value) !== null;
}

function requireIsoDate(iso: IsoDate): Date {
  const utc = parseIsoDate(iso);
  if (!utc) throw new RangeError(`Invalid Gregorian date: ${iso}`);
  return utc;
}

export function formatIsoDate({ year, month, day }: GregorianParts): IsoDate {
  if (!(year >= 1 && year <= 9999)) throw new RangeError('Gregorian year outside YYYY range');
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function gregorianParts(iso: IsoDate): GregorianParts {
  return utcParts(requireIsoDate(iso));
}

const DATE_FIELDS = { year: 'numeric', month: '2-digit', day: '2-digit' } as const;

export function todayIso(now = new Date(), timeZone?: string): IsoDate {
  const parts = new Intl.DateTimeFormat('en-CA', { ...DATE_FIELDS, timeZone }).formatToParts(now);
  return formatIsoDate({
    year: Number(parts.find(({ type }) => type === 'year')?.value),
    month: Number(parts.find(({ type }) => type === 'month')?.value),
    day: Number(parts.find(({ type }) => type === 'day')?.value),
  });
}

function wallTimeAsUtc(formatter: Intl.DateTimeFormat, at: number): number {
  const parts = formatter.formatToParts(at);
  const numberPart = (field: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find(({ type }) => type === field)?.value);
  const year = numberPart('year');
  const beforeCommonEra = parts.some(({ type, value }) => type === 'era' && value === 'BC');
  const utc = dateAtUtc({
    year: beforeCommonEra ? 1 - year : year,
    month: numberPart('month'),
    day: numberPart('day'),
  });
  return utc.setUTCHours(numberPart('hour'), numberPart('minute'), numberPart('second'), 0);
}

export function localDateTimeToEpoch(
  localDate: IsoDate,
  time: string,
  timeZone: string,
): number | null {
  const utc = parseIsoDate(localDate);
  if (!utc || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || /^[+-]/.test(timeZone)) {
    return null;
  }

  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat('en-CA', {
      ...DATE_FIELDS,
      timeZone,
      era: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
  } catch {
    return null;
  }

  const wall = utc.setUTCHours(Number(time.slice(0, 2)), Number(time.slice(3)), 0, 0);
  // Sampling both sides captures offsets before and after a nearby transition.
  // Round-tripping each candidate discards gap times and exposes both overlap instants.
  let earliest: number | null = null;
  for (const sample of [wall - DAY_MS, wall, wall + DAY_MS]) {
    const offset = wallTimeAsUtc(formatter, sample) - sample;
    const candidate = wall - offset;
    if (wallTimeAsUtc(formatter, candidate) === wall) {
      earliest = earliest === null ? candidate : Math.min(earliest, candidate);
    }
  }
  return earliest;
}

export function addDays(iso: IsoDate, n: number): IsoDate {
  if (!Number.isInteger(n)) throw new RangeError('Day offset must be an integer');
  const utc = requireIsoDate(iso);
  utc.setUTCDate(utc.getUTCDate() + n);
  return formatIsoDate(utcParts(utc));
}

export function daysBetween(from: IsoDate, to: IsoDate): number {
  const start = requireIsoDate(from).setUTCHours(12, 0, 0, 0);
  const end = requireIsoDate(to).setUTCHours(12, 0, 0, 0);
  return (end - start) / DAY_MS;
}

export function weekdayIso(iso: IsoDate): IsoWeekday {
  return (requireIsoDate(iso).getUTCDay() || 7) as IsoWeekday;
}

export function weekStart(iso: IsoDate): IsoDate {
  return addDays(iso, -((weekdayIso(iso) + 1) % 7));
}

export function weekDates(iso: IsoDate): IsoDate[] {
  const start = weekStart(iso);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

export function formatGregorian(iso: IsoDate, style: 'persian' | 'compact-en'): string {
  const { year, month, day } = gregorianParts(iso);
  if (style === 'compact-en') return `${day} ${MONTHS_EN[month - 1]} ${year}`;
  return toPersianDigits(`${day} ${MONTHS_FA[month - 1]} ${year}`);
}
