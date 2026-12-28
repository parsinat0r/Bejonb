import { describe, expect, it } from 'vitest';
import { addDays, todayIso } from '../../src/lib/domain/date/gregorian';
import { isRedDay, officialHolidayTitle } from '../../src/lib/domain/date/holidays';
import { monthDays } from '../../src/lib/domain/date/month-model';
import {
  OCCASION_CATEGORIES,
  OCCASION_CATEGORY_LABELS,
  filterOccasions,
  occasionsOn,
} from '../../src/lib/domain/date/occasions';
import occasionData from '../../src/lib/domain/date/occasion-data.json';
import manifest from '../../design/upstream/MANIFEST.json';
import fixture from '../fixtures/android/occasion-cases.json';

describe('occasion data provenance', () => {
  it('matches pinned Android source hashes and record counts', () => {
    const occasionsEntry = manifest.entries.find(
      (entry) => entry.source === occasionData.provenance.occasions.source,
    );
    const holidaysEntry = manifest.entries.find(
      (entry) => entry.source === occasionData.provenance.holidays.source,
    );

    expect(occasionsEntry?.sha256).toBe(occasionData.provenance.occasions.sha256);
    expect(holidaysEntry?.sha256).toBe(occasionData.provenance.holidays.sha256);

    const counted = [
      occasionData.iranSolar,
      occasionData.hijriReligious,
      occasionData.worldGregorian,
      occasionData.onThisDayJalali,
      occasionData.onThisDayGregorian,
    ].reduce(
      (sum, map) => sum + Object.values(map).reduce((n, list) => n + list.length, 0),
      0,
    );
    expect(counted).toBe(occasionData.provenance.occasions.recordCount);
    expect(Object.keys(occasionData.officialHolidays).length).toBe(
      occasionData.provenance.holidays.recordCount,
    );
    expect(OCCASION_CATEGORIES).toEqual([
      'IRAN_NATIONAL_ANCIENT',
      'RELIGIOUS',
      'WORLD_FAMOUS',
      'ON_THIS_DAY_BIO',
    ]);
    for (const category of OCCASION_CATEGORIES) {
      expect(OCCASION_CATEGORY_LABELS[category].length).toBeGreaterThan(0);
    }
  });
});

describe('occasions and official holidays', () => {
  it.each(fixture.cases)('matches pinned case: $name', (testCase) => {
    expect(officialHolidayTitle(testCase.date)).toBe(testCase.expectOfficialHoliday);
    expect(isRedDay(testCase.date)).toBe(testCase.expectRedDay);

    const occasions = occasionsOn(testCase.date);
    const categories = new Set(occasions.map((item) => item.category));
    for (const category of testCase.expectCategories) {
      expect(categories.has(category as never)).toBe(true);
    }
    for (const substring of testCase.expectTitleSubstrings) {
      expect(occasions.some((item) => item.title.includes(substring))).toBe(true);
    }
    if (testCase.expectCategories.length === 0) {
      expect(occasions).toEqual([]);
    }
    occasions.forEach((occasion, index) => {
      expect(occasion.id).toBe(`occasion:${testCase.date}:${index}`);
    });
  });

  it('filters occasions by category without affecting holiday status or source order', () => {
    // 2026-03-14 = Pi Day (WORLD_FAMOUS) + Einstein/Hawking (ON_THIS_DAY_BIO)
    const all = occasionsOn('2026-03-14');
    const worldOnly = filterOccasions(all, new Set(['WORLD_FAMOUS']));
    const bioOnly = filterOccasions(all, new Set(['ON_THIS_DAY_BIO']));

    expect(worldOnly.every((item) => item.category === 'WORLD_FAMOUS')).toBe(true);
    expect(worldOnly.length).toBeGreaterThan(0);
    expect(bioOnly.every((item) => item.category === 'ON_THIS_DAY_BIO')).toBe(true);
    expect(bioOnly.some((item) => item.title.includes('اینشتین'))).toBe(true);
    expect(bioOnly.map((item) => item.id)).toEqual(
      all.filter((item) => item.category === 'ON_THIS_DAY_BIO').map((item) => item.id),
    );

    // 2026-06-25 (Tasua) stays a red day even when all occasion categories are hidden.
    expect(filterOccasions(occasionsOn('2026-06-25'), new Set())).toEqual([]);
    expect(isRedDay('2026-06-25')).toBe(true);
  });

  it('adds day 256 programmer occasion on leap and common years only', () => {
    expect(
      occasionsOn('2024-09-12').some((item) => item.title === 'روز جهانی برنامه‌نویس'),
    ).toBe(true);
    expect(
      occasionsOn('2024-09-13').some((item) => item.title === 'روز جهانی برنامه‌نویس'),
    ).toBe(false);
    expect(
      occasionsOn('2026-09-12').some((item) => item.title === 'روز جهانی برنامه‌نویس'),
    ).toBe(false);
    expect(
      occasionsOn('2026-09-13').some((item) => item.title === 'روز جهانی برنامه‌نویس'),
    ).toBe(true);
  });
});

describe('tri-calendar monthDays', () => {
  it('builds Esfand leap and common months with contiguous dates', () => {
    const leapEsfand = monthDays('jalali', 1403, 12, '2025-03-20');
    expect(leapEsfand).toHaveLength(30);
    expect(leapEsfand[0]?.date).toBe('2025-02-19');
    expect(leapEsfand[29]?.date).toBe('2025-03-20');
    expect(leapEsfand[29]?.jalali).toEqual({ year: 1403, month: 12, day: 30 });
    expect(leapEsfand.filter((day) => day.isToday).map((day) => day.date)).toEqual(['2025-03-20']);

    const commonEsfand = monthDays('jalali', 1404, 12, '2026-03-19');
    expect(commonEsfand).toHaveLength(29);
    expect(commonEsfand[28]?.jalali).toEqual({ year: 1404, month: 12, day: 29 });

    for (let i = 1; i < leapEsfand.length; i++) {
      expect(leapEsfand[i]?.date).toBe(addDays(leapEsfand[i - 1]!.date, 1));
    }
  });

  it('builds Gregorian leap and common February months', () => {
    const leapFeb = monthDays('gregorian', 2024, 2, '2024-02-29');
    expect(leapFeb).toHaveLength(29);
    expect(leapFeb[28]?.gregorian).toEqual({ year: 2024, month: 2, day: 29 });

    const commonFeb = monthDays('gregorian', 2026, 2, '2026-02-28');
    expect(commonFeb).toHaveLength(28);
    expect(commonFeb[27]?.gregorian).toEqual({ year: 2026, month: 2, day: 28 });
  });

  it('builds Hijri months without colliding across years', () => {
    const muharram1448 = monthDays('hijri', 1448, 1, '2026-06-25');
    expect(muharram1448.length).toBeGreaterThanOrEqual(29);
    expect(muharram1448.length).toBeLessThanOrEqual(30);
    expect(muharram1448.every((day) => day.hijri.year === 1448 && day.hijri.month === 1)).toBe(true);
    expect(muharram1448.find((day) => day.date === '2026-06-25')?.hijri.day).toBe(9);
    expect(muharram1448.find((day) => day.date === '2026-06-25')?.isRedDay).toBe(true);

    const muharram1447 = monthDays('hijri', 1447, 1, '2026-06-25');
    expect(muharram1447.every((day) => day.hijri.year === 1447 && day.hijri.month === 1)).toBe(true);
    expect(muharram1447[0]?.date).not.toBe(muharram1448[0]?.date);
  });

  it('keeps occasions identical across today values and timezone boundary instants', () => {
    const instant = new Date('2026-03-20T22:30:00Z');
    const tehranToday = todayIso(instant, 'Asia/Tehran');
    const laToday = todayIso(instant, 'America/Los_Angeles');
    expect(tehranToday).toBe('2026-03-21');
    expect(laToday).toBe('2026-03-20');

    const tehranGrid = monthDays('jalali', 1405, 1, tehranToday);
    const laGrid = monthDays('jalali', 1405, 1, laToday);
    expect(tehranGrid.filter((day) => day.isToday).map((day) => day.date)).toEqual(['2026-03-21']);
    expect(laGrid.filter((day) => day.isToday)).toEqual([]);
    expect(tehranGrid.map((day) => day.occasions)).toEqual(laGrid.map((day) => day.occasions));
  });

  it('rejects out-of-range month numbers', () => {
    expect(() => monthDays('gregorian', 2026, 0, '2026-01-01')).toThrow(RangeError);
    expect(() => monthDays('jalali', 1405, 13, '2026-03-21')).toThrow(RangeError);
    expect(() => monthDays('hijri', 1448, 0, '2026-06-25')).toThrow(RangeError);
  });
});
