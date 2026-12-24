import { describe, expect, it } from 'vitest';

import {
  addDays,
  formatGregorian,
  localDateTimeToEpoch,
  todayIso,
  weekdayIso,
  weekDates,
  weekStart,
} from '../../src/lib/domain/date/gregorian';
import { formatHijri, hijriParts } from '../../src/lib/domain/date/hijri';
import { formatJalali, jalaliParts, jalaliToIso, monthLength } from '../../src/lib/domain/date/jalali';

describe('Gregorian calendar dates', () => {
  it('uses the requested local day on opposite sides of UTC midnight', () => {
    const instant = new Date('2026-12-08T20:30:00Z');
    expect(todayIso(instant, 'Asia/Tehran')).toBe('2026-12-09');
    expect(todayIso(instant, 'UTC')).toBe('2026-12-08');
  });

  it('uses the host time zone when the caller omits it', () => {
    const hostZone = new Intl.DateTimeFormat().resolvedOptions().timeZone;
    const instant = new Date('2026-12-08T20:30:00Z');
    expect(todayIso(instant)).toEqual(expect.stringMatching(/^2026-12-0[89]$/));
    expect(todayIso(instant)).toBe(todayIso(instant, hostZone));
  });

  it('steps across leap days, year boundaries and years below 100', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('0099-12-31', 1)).toBe('0100-01-01');
  });

  it('uses ISO weekday numbering and groups the week Saturday through Friday', () => {
    expect(weekdayIso('2026-12-12')).toBe(6);
    expect(weekdayIso('2026-12-13')).toBe(7);
    expect(weekdayIso('2026-12-14')).toBe(1);
    expect(weekStart('2026-12-18')).toBe('2026-12-12');
    expect(weekDates('2026-12-12')).toEqual([
      '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15',
      '2026-12-16', '2026-12-17', '2026-12-18',
    ]);
  });
});

describe('Gregorian wall times', () => {
  it.each([
    ['2026-12-09', '00:30', 'Asia/Tehran', '2026-12-08T21:00:00Z'],
    ['2026-06-25', '09:15', 'Asia/Tehran', '2026-06-25T05:45:00Z'],
    ['2026-06-25', '09:15', 'Asia/Kathmandu', '2026-06-25T03:30:00Z'],
    ['2027-01-01', '00:00', 'Asia/Tehran', '2026-12-31T20:30:00Z'],
    ['0099-01-02', '00:00', 'UTC', '0099-01-02T00:00:00Z'],
  ])('resolves %s %s in %s to %s', (date, time, zone, expected) => {
    expect(localDateTimeToEpoch(date, time, zone)).toBe(Date.parse(expected));
  });

  it('omits a New York wall time skipped by the spring DST transition', () => {
    expect(localDateTimeToEpoch('2026-03-08', '02:30', 'America/New_York')).toBeNull();
    expect(localDateTimeToEpoch('2026-03-08', '03:00', 'America/New_York'))
      .toBe(Date.parse('2026-03-08T07:00:00Z'));
  });

  it('chooses the earlier of the two instants for an overlapping New York wall time', () => {
    expect(localDateTimeToEpoch('2026-11-01', '01:30', 'America/New_York'))
      .toBe(Date.parse('2026-11-01T05:30:00Z'));
    expect(localDateTimeToEpoch('2026-11-01', '02:00', 'America/New_York'))
      .toBe(Date.parse('2026-11-01T07:00:00Z'));
  });

  it.each([
    ['2026-02-29', '09:15', 'UTC'],
    ['2026-13-01', '09:15', 'UTC'],
    ['2026-12-00', '09:15', 'UTC'],
    ['2026-6-25', '09:15', 'UTC'],
    ['2026-06-25T00:00:00Z', '09:15', 'UTC'],
    ['0000-06-25', '09:15', 'UTC'],
    ['2026-06-25', '9:15', 'UTC'],
    ['2026-06-25', '24:00', 'UTC'],
    ['2026-06-25', '09:60', 'UTC'],
    ['2026-06-25', '09:15:00', 'UTC'],
    ['2026-06-25', '09:15', 'Unknown/Zone'],
    ['2026-06-25', '09:15', '+03:30'],
  ])('rejects invalid date, time or zone (%s %s %s)', (date, time, zone) => {
    expect(localDateTimeToEpoch(date, time, zone)).toBeNull();
  });
});

describe('Gregorian display', () => {
  it('keeps the Android Persian month labels and compact ASCII date', () => {
    expect(formatGregorian('2026-12-22', 'persian')).toBe('۲۲ دسامبر ۲۰۲۶');
    expect(formatGregorian('2026-12-22', 'compact-en')).toBe('22 Dec 2026');
  });
});

describe('Jalali dates', () => {
  it.each([
    ['2026-12-08', { year: 1405, month: 9, day: 17 }],
    ['2026-03-21', { year: 1405, month: 1, day: 1 }],
    ['2027-01-01', { year: 1405, month: 10, day: 11 }],
  ] as const)('converts %s to the pinned Android date and back', (iso, date) => {
    expect(jalaliParts(iso)).toEqual(date);
    expect(jalaliToIso(date.year, date.month, date.day)).toBe(iso);
  });

  it('round-trips every valid day of 1404 through 1406 and keeps consecutive days distinct', () => {
    let iso = '2025-03-21';
    let visited = 0;
    for (let year = 1404; year <= 1406; year++) {
      for (let month = 1; month <= 12; month++) {
        const length = monthLength(year, month);
        for (let day = 1; day <= length; day++) {
          expect(jalaliToIso(year, month, day)).toBe(iso);
          expect(jalaliParts(iso)).toEqual({ year, month, day });
          iso = addDays(iso, 1);
          visited++;
        }
      }
    }
    const expectedDays = (Date.parse('2028-03-20') - Date.parse('2025-03-21')) / 86_400_000;
    expect(visited).toBe(expectedDays);
    expect(iso).toBe('2028-03-20');
  });

  it('allows Esfand 30 in 1403 and rejects it in 1404', () => {
    expect(monthLength(1403, 12)).toBe(30);
    expect(jalaliToIso(1403, 12, 30)).toBe('2025-03-20');
    expect(jalaliParts('2025-03-20')).toEqual({ year: 1403, month: 12, day: 30 });
    expect(jalaliParts('2025-03-21')).toEqual({ year: 1404, month: 1, day: 1 });
    expect(monthLength(1404, 12)).toBe(29);
    expect(() => jalaliToIso(1404, 12, 30)).toThrow(RangeError);
  });

  it('formats the Android short and long date and the padded numeric form', () => {
    expect(formatJalali('2026-12-08', 'long')).toBe('۱۷ آذر ۱۴۰۵');
    expect(formatJalali('2026-12-08', 'short')).toBe('۱۷ آذر');
    expect(formatJalali('2026-12-08', 'numeric')).toBe('۱۴۰۵/۰۹/۱۷');
  });
});

describe('tabular Hijri dates', () => {
  it.each([
    ['2026-06-17', { year: 1448, month: 1, day: 1 }],
    ['2026-06-25', { year: 1448, month: 1, day: 9 }],
    ['2026-12-15', { year: 1448, month: 7, day: 5 }],
  ] as const)('converts %s by the pinned Android calculation', (iso, expected) => {
    expect(hijriParts(iso)).toEqual(expected);
  });

  it('formats Muharram in Persian or as a padded numeric date', () => {
    expect(formatHijri('2026-06-25')).toBe('۹ محرم ۱۴۴۸');
    expect(formatHijri('2026-06-25', 'numeric')).toBe('۱۴۴۸/۰۱/۰۹');
  });
});
