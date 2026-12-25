import type { IsoDate } from '../model';
import { weekdayIso } from './gregorian';
import { jalaliParts } from './jalali';
import rawData from './occasion-data.json';

// Official public holidays for Jalali 1404–1405 from IranianHolidays.kt at 2b6c62a.
const OFFICIAL_HOLIDAYS: Readonly<Record<string, string>> = (() => {
  const table = rawData.officialHolidays as Record<string, string>;
  for (const [key, title] of Object.entries(table)) {
    if (!/^\d{4}\/\d{2}\/\d{2}$/.test(key) || typeof title !== 'string' || title.length === 0) {
      throw new Error(`Invalid official holiday entry: ${key}`);
    }
  }
  return table;
})();

export function jalaliKey(date: IsoDate): string {
  const { year, month, day } = jalaliParts(date);
  return `${String(year).padStart(4, '0')}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
}

export function officialHolidayTitle(date: IsoDate): string | null {
  return OFFICIAL_HOLIDAYS[jalaliKey(date)] ?? null;
}

export function isRedDay(date: IsoDate): boolean {
  return weekdayIso(date) === 5 || officialHolidayTitle(date) !== null;
}
