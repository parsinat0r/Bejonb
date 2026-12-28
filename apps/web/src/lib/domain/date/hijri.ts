import type { IsoDate } from '../model';
import { toPersianDigits } from '../text/digits';
import { gregorianParts } from './gregorian';

export interface HijriParts {
  year: number;
  month: number;
  day: number;
}

const MONTHS = [
  'محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی',
  'جمادی‌الاول', 'جمادی‌الثانی', 'رجب', 'شعبان',
  'رمضان', 'شوال', 'ذی‌القعده', 'ذی‌الحجه',
];

// Astronomical/Kuwaiti tabular conversion from HijriCalendar.kt at 2b6c62a.
export function hijriParts(iso: IsoDate): HijriParts {
  const { year, month, day } = gregorianParts(iso);
  const monthShift = Math.trunc((14 - month) / 12);
  const adjustedYear = year + 4800 - monthShift;
  const adjustedMonth = month + 12 * monthShift - 3;
  const julianDay = day + Math.trunc((153 * adjustedMonth + 2) / 5) + 365 * adjustedYear +
    Math.trunc(adjustedYear / 4) - Math.trunc(adjustedYear / 100) +
    Math.trunc(adjustedYear / 400) - 32045;

  let days = julianDay - 1948440 + 10632;
  const cycle = Math.floor((days - 1) / 10631);
  days = days - 10631 * cycle + 354;
  const cycleYear = Math.floor((10985 - days) / 5316) * Math.floor((50 * days) / 17719) +
    Math.floor(days / 5670) * Math.floor((43 * days) / 15238);
  days = days - Math.floor((30 - cycleYear) / 15) * Math.floor((17719 * cycleYear) / 50) -
    Math.floor(cycleYear / 16) * Math.floor((15238 * cycleYear) / 43) + 29;
  const hijriMonth = Math.floor((24 * days) / 709);
  const hijriDay = days - Math.floor((709 * hijriMonth) / 24);
  return {
    year: 30 * cycle + cycleYear - 30,
    month: Math.min(12, Math.max(1, hijriMonth)),
    day: Math.min(30, Math.max(1, hijriDay)),
  };
}

export function formatHijri(iso: IsoDate, style: 'long' | 'numeric' = 'long'): string {
  const { year, month, day } = hijriParts(iso);
  if (style === 'numeric') {
    return toPersianDigits(`${String(year).padStart(4, '0')}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`);
  }
  return toPersianDigits(`${day} ${MONTHS[month - 1]} ${year}`);
}
