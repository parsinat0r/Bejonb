import type { IsoDate } from '../model';
import { daysBetween, formatIsoDate, gregorianParts } from './gregorian';
import { hijriParts } from './hijri';
import { jalaliParts } from './jalali';
import rawData from './occasion-data.json';

export type OccasionCategory =
  | 'IRAN_NATIONAL_ANCIENT'
  | 'RELIGIOUS'
  | 'WORLD_FAMOUS'
  | 'ON_THIS_DAY_BIO';

export interface CalendarOccasion {
  title: string;
  subtitle: string;
  category: OccasionCategory;
  isHoliday: boolean;
}

export interface Occasion extends CalendarOccasion {
  id: string;
}

export const OCCASION_CATEGORIES: readonly OccasionCategory[] = [
  'IRAN_NATIONAL_ANCIENT',
  'RELIGIOUS',
  'WORLD_FAMOUS',
  'ON_THIS_DAY_BIO',
];

export const OCCASION_CATEGORY_LABELS: Readonly<Record<OccasionCategory, string>> = {
  IRAN_NATIONAL_ANCIENT: 'ملی و ایران باستان',
  RELIGIOUS: 'مذهبی',
  WORLD_FAMOUS: 'مناسبت‌های جهانی',
  ON_THIS_DAY_BIO: 'در این روز (تولد و درگذشت)',
};

const VALID_CATEGORIES = new Set<string>(OCCASION_CATEGORIES);

function validateTable(
  table: Record<string, CalendarOccasion[]>,
  name: string,
): Record<string, readonly CalendarOccasion[]> {
  for (const [key, list] of Object.entries(table)) {
    if (!/^\d{1,2}-\d{1,2}$/.test(key) || !Array.isArray(list)) {
      throw new Error(`Invalid occasion table entry: ${name}.${key}`);
    }
    for (const item of list) {
      if (
        typeof item.title !== 'string' ||
        typeof item.subtitle !== 'string' ||
        !VALID_CATEGORIES.has(item.category) ||
        typeof item.isHoliday !== 'boolean'
      ) {
        throw new Error(`Invalid occasion record: ${name}.${key}`);
      }
    }
  }
  return table;
}

// Runtime-validated compile-time data extracted from CalendarOccasions.kt at 2b6c62a.
const IRAN_SOLAR = validateTable(rawData.iranSolar as Record<string, CalendarOccasion[]>, 'iranSolar');
const HIJRI_RELIGIOUS = validateTable(
  rawData.hijriReligious as Record<string, CalendarOccasion[]>,
  'hijriReligious',
);
const WORLD_GREGORIAN = validateTable(
  rawData.worldGregorian as Record<string, CalendarOccasion[]>,
  'worldGregorian',
);
const ON_THIS_DAY_JALALI = validateTable(
  rawData.onThisDayJalali as Record<string, CalendarOccasion[]>,
  'onThisDayJalali',
);
const ON_THIS_DAY_GREGORIAN = validateTable(
  rawData.onThisDayGregorian as Record<string, CalendarOccasion[]>,
  'onThisDayGregorian',
);

const PROGRAMMERS_DAY: CalendarOccasion = {
  title: 'روز جهانی برنامه‌نویس',
  subtitle: 'روز ۲۵۶ام سال (۲ به توان ۸)',
  category: 'WORLD_FAMOUS',
  isHoliday: false,
};

function dayOfYear(date: IsoDate): number {
  const { year } = gregorianParts(date);
  return daysBetween(formatIsoDate({ year, month: 1, day: 1 }), date) + 1;
}

export function occasionsOn(date: IsoDate): readonly Occasion[] {
  const g = gregorianParts(date);
  const j = jalaliParts(date);
  const h = hijriParts(date);
  const gKey = `${g.month}-${g.day}`;
  const jKey = `${j.month}-${j.day}`;
  const hKey = `${h.month}-${h.day}`;

  const raw: CalendarOccasion[] = [
    ...(IRAN_SOLAR[jKey] ?? []),
    ...(HIJRI_RELIGIOUS[hKey] ?? []),
    ...(WORLD_GREGORIAN[gKey] ?? []),
    ...(dayOfYear(date) === 256 ? [PROGRAMMERS_DAY] : []),
    ...(ON_THIS_DAY_JALALI[jKey] ?? []),
    ...(ON_THIS_DAY_GREGORIAN[gKey] ?? []),
  ];

  return raw.map((item, index) => ({
    ...item,
    id: `occasion:${date}:${index}`,
  }));
}

export function filterOccasions(
  occasions: readonly Occasion[],
  enabled: ReadonlySet<OccasionCategory>,
): readonly Occasion[] {
  return occasions.filter((item) => enabled.has(item.category));
}
