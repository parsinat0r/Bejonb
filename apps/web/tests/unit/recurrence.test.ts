import { describe, expect, it } from 'vitest';
import { addDays } from '../../src/lib/domain/date/gregorian';
import {
  applyScopedDelete, applyScopedEdit, isRecurring, occurrenceDates, occurrenceKey, occursOn,
  skipOccurrence, unskipOccurrence,
} from '../../src/lib/domain/engine/recurrence';
import { createStudyItem } from '../../src/lib/domain/model';
import type { RecurrenceRule, RecurrenceType, StudyItem } from '../../src/lib/domain/model';
import matrix from '../fixtures/android/recurrence-matrix.json';

function rule(type: RecurrenceType, changes: Partial<RecurrenceRule> = {}): RecurrenceRule {
  return {
    type, daysOfWeek: [], intervalDays: 1, intervalHours: null, dayOfMonth: null,
    endDate: null, skippedDates: [], ...changes,
  };
}

function item(recurrence: RecurrenceRule | null = null, changes: Partial<StudyItem> = {}): StudyItem {
  return createStudyItem({ id: 'item_1', title: 'Test', scheduledDate: '2026-12-12', recurrence, ...changes });
}

describe('pinned Android RecurrenceEngineTest', () => {
  it('daily recurrence honors anchor, endDate, archive and delete', () => {
    const daily = item(rule('DAILY', { endDate: '2026-12-15' }));
    expect(['2026-12-11', '2026-12-12', '2026-12-15', '2026-12-16'].map((day) => occursOn(daily, day)))
      .toEqual([false, true, true, false]);
    expect(occursOn({ ...daily, isArchived: true }, '2026-12-13')).toBe(false);
    expect(occursOn({ ...daily, deletedAt: 1 }, '2026-12-13')).toBe(false);
  });

  it('weekdays recurrence matches Iranian Sat through Wed only', () => {
    const weekdays = item(rule('WEEKDAYS'));
    expect(['12', '13', '14', '15', '16', '17', '18'].map((day) => occursOn(weekdays, `2026-12-${day}`)))
      .toEqual([true, true, true, true, true, false, false]);
  });

  it('specific days zoj-fard, weekly and interval days work cleanly', () => {
    const zoj = item(rule('SPECIFIC_DAYS', { daysOfWeek: [6, 1, 3] }));
    expect(['12', '13', '14'].map((day) => occursOn(zoj, `2026-12-${day}`))).toEqual([true, false, true]);
    const every3 = item(rule('INTERVAL_DAYS', { intervalDays: 3 }));
    expect(['12', '14', '15'].map((day) => occursOn(every3, `2026-12-${day}`))).toEqual([true, false, true]);
    expect(occurrenceKey(every3, '2026-12-15')).toBe('2026-12-15');
    expect(occurrenceKey(item(), '2026-12-15')).toBe('ONCE');
  });
});

describe('occurrence identity and dates', () => {
  it('uses the date key for recurring records even when their interval is hourly', () => {
    const hourly = item(rule('DAILY', { intervalHours: 6 }), { scheduledTime: '07:00' });
    expect(isRecurring(hourly)).toBe(true);
    expect(occurrenceKey(hourly, '2026-12-14')).toBe('2026-12-14');
    expect(occurrenceDates(hourly, '2026-12-14', '2026-12-14')).toEqual(['2026-12-14']);
    expect(hourly.scheduledTime).toBe('07:00');
  });

  it('treats a NONE rule as a one-off regardless of recurrence-only fields', () => {
    const once = item(rule('NONE', { endDate: '2026-12-11', skippedDates: ['2026-12-12'] }));
    expect(isRecurring(once)).toBe(false);
    expect(occurrenceKey(once, '2026-12-12')).toBe('ONCE');
    expect(occurrenceDates(once, '2026-12-11', '2026-12-14')).toEqual(['2026-12-12']);
    expect(occurrenceDates(once, '2026-12-13', '2026-12-14')).toEqual([]);
  });

  it('uses an inclusive window bounded by the anchor and end, omitting an exact skipped day', () => {
    const daily = item(rule('DAILY', { endDate: '2026-12-15', skippedDates: ['2026-12-13'] }));
    expect(occurrenceDates(daily, '2026-12-10', '2026-12-18'))
      .toEqual(['2026-12-12', '2026-12-14', '2026-12-15']);
    expect(occurrenceDates(daily, '2026-12-13', '2026-12-14')).toEqual(['2026-12-14']);
  });

  it('returns an empty result for reversed windows, missing or invalid anchors, and inactive tasks', () => {
    const daily = item(rule('DAILY'));
    expect(occurrenceDates(daily, '2026-12-15', '2026-12-14')).toEqual([]);
    for (const changes of [{ scheduledDate: null }, { scheduledDate: '2026-02-30' }, { deletedAt: 0 }, { isArchived: true }]) {
      expect(occurrenceDates({ ...daily, ...changes }, '2026-12-12', '2026-12-15')).toEqual([]);
    }
  });

  it('ignores a malformed end date and uses at least one day for an interval', () => {
    const daily = item(rule('INTERVAL_DAYS', { intervalDays: 0, endDate: '2026-02-30' }));
    expect(occurrenceDates(daily, '2026-12-13', '2026-12-14')).toEqual(['2026-12-13', '2026-12-14']);
  });

  it('returns an occurrence on the last representable date without stepping beyond it', () => {
    const daily = item(rule('DAILY'), { scheduledDate: '9999-12-30' });
    expect(occurrenceDates(daily, '9999-12-31', '9999-12-31')).toEqual(['9999-12-31']);
  });

  it('clamps a monthly day of 31 to leap and non-leap Esfand endings', () => {
    const monthly = item(rule('MONTHLY', { dayOfMonth: 31 }), { scheduledDate: '2024-09-21' });
    expect(occurrenceDates(monthly, '2025-03-18', '2025-03-21')).toEqual(['2025-03-20']);
    expect(occurrenceDates(monthly, '2026-03-18', '2026-03-21')).toEqual(['2026-03-20']);
    const implicit = { ...monthly, recurrence: rule('MONTHLY') };
    expect(occurrenceDates(implicit, '2025-03-18', '2025-03-21')).toEqual(['2025-03-20']);
  });
});

describe('Kotlin date matrix', () => {
  it.each(matrix.series)('matches every day and enumerates exact dates for $rule.type', ({ rule: wire, occurs }) => {
    const series = item(wire as RecurrenceRule, { scheduledDate: matrix.anchor });
    const dates = Array.from({ length: matrix.days }, (_, index) => addDays(matrix.from, index));
    expect(dates.at(-1)).toBe(matrix.to);
    expect(dates.map((date) => occursOn(series, date) ? '1' : '0').join('')).toBe(occurs);
    expect(occurrenceDates(series, matrix.from, matrix.to))
      .toEqual(dates.filter((_, index) => occurs[index] === '1'));
  });
});

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

const now = 90_000;
const cutoff = '2027-01-01';

describe('skip and unskip', () => {
  it('skips the exact date once, then restores it while keeping other skips', () => {
    const original = deepFreeze(item(rule('DAILY', { skippedDates: ['2026-12-15'] }), { updatedAt: 123 }));
    const first = skipOccurrence(original, cutoff);
    expect(first).toMatchObject({
      id: original.id, scheduledDate: original.scheduledDate, updatedAt: 123,
      recurrence: { skippedDates: ['2026-12-15', cutoff] },
    });
    expect(first).not.toBe(original);
    expect(first.recurrence).not.toBe(original.recurrence);
    expect(occursOn(first, cutoff)).toBe(false);
    const repeated = deepFreeze(skipOccurrence(first, cutoff));
    expect(repeated.recurrence?.skippedDates).toEqual(['2026-12-15', cutoff]);
    const restored = unskipOccurrence(repeated, cutoff);
    expect(restored).toEqual(original);
    expect(restored).not.toBe(repeated);
    expect(occursOn(restored, cutoff)).toBe(true);
    expect(occursOn(restored, '2026-12-15')).toBe(false);
  });

  it('leaves one-offs unskipped and returns the original when there is no skip to undo', () => {
    const plain = deepFreeze(item());
    const none = deepFreeze(item(rule('NONE')));
    const recurring = deepFreeze(item(rule('WEEKLY')));
    expect(skipOccurrence(plain, cutoff)).toBe(plain);
    expect(skipOccurrence(none, cutoff)).toBe(none);
    expect(unskipOccurrence(plain, cutoff)).toBe(plain);
    expect(unskipOccurrence(recurring, cutoff)).toBe(recurring);
  });

  it('can remove an old skipped date from a stored NONE rule', () => {
    const none = deepFreeze(item(rule('NONE', { skippedDates: [cutoff] })));
    expect(unskipOccurrence(none, cutoff).recurrence?.skippedDates).toEqual([]);
  });
});

describe('scoped recurrence changes', () => {
  const original = deepFreeze(item(rule('DAILY', {
    intervalHours: 6, endDate: '2027-01-10', skippedDates: ['2026-12-20'],
  }), { createdAt: 12, updatedAt: 34, scheduledTime: '07:30' }));
  const edited = deepFreeze({
    ...original, title: 'Revised', scheduledDate: '2026-12-27', scheduledTime: '08:30',
    recurrence: rule('DAILY', { intervalHours: 8, endDate: '2027-01-20', skippedDates: ['2027-01-03'] }),
  });

  it('THIS_ONLY delete skips the date and leaves the original series active', () => {
    const result = applyScopedDelete(original, cutoff, 'THIS_ONLY', now);
    expect(result).toEqual({
      ...original, updatedAt: now, recurrence: { ...original.recurrence, skippedDates: ['2026-12-20', cutoff] },
    });
    expect(occursOn(result, cutoff)).toBe(false);
    expect(occursOn(result, '2027-01-02')).toBe(true);
  });

  it('THIS_ONLY edit skips the original occurrence and inserts a one-off copy', () => {
    const result = applyScopedEdit(original, edited, cutoff, 'THIS_ONLY', 'single', now);
    expect(result).toEqual([
      { ...original, updatedAt: now, recurrence: { ...original.recurrence, skippedDates: ['2026-12-20', cutoff] } },
      { ...edited, id: 'single', recurrence: null, scheduledDate: cutoff, createdAt: now, updatedAt: now },
    ]);
    const [old, single] = result;
    expect(old).not.toBe(original);
    expect(single).not.toBe(edited);
    expect(occurrenceKey(single!, cutoff)).toBe('ONCE');
  });

  it('THIS_AND_FUTURE delete after the anchor ends the original series one day before the cutoff', () => {
    const result = applyScopedDelete(original, cutoff, 'THIS_AND_FUTURE', now);
    expect(result).toEqual({
      ...original, updatedAt: now, recurrence: { ...original.recurrence, endDate: '2026-12-31' },
    });
    expect(occurrenceDates(result, '2026-12-30', '2027-01-02')).toEqual(['2026-12-30', '2026-12-31']);
  });

  it('THIS_AND_FUTURE edit after the anchor splits the series and anchors the new ID at the cutoff', () => {
    const result = applyScopedEdit(original, edited, cutoff, 'THIS_AND_FUTURE', 'new-series', now);
    expect(result).toEqual([
      { ...original, updatedAt: now, recurrence: { ...original.recurrence, endDate: '2026-12-31' } },
      { ...edited, id: 'new-series', scheduledDate: cutoff, createdAt: now, updatedAt: now },
    ]);
    const [old, future] = result;
    expect(old!.recurrence).not.toBe(original.recurrence);
    expect(occurrenceDates(future!, '2026-12-30', '2027-01-04'))
      .toEqual(['2027-01-01', '2027-01-02', '2027-01-04']);
  });

  it.each([
    { name: 'at the anchor', anchor: '2026-12-12', date: '2026-12-12' },
    { name: 'before the anchor', anchor: '2026-12-12', date: '2026-12-11' },
    { name: 'with a missing anchor', anchor: null, date: cutoff },
    { name: 'with an invalid anchor', anchor: '2026-02-30', date: cutoff },
  ])('THIS_AND_FUTURE $name replaces or tombstones the original ID', ({ anchor, date }) => {
    const source = deepFreeze({ ...original, scheduledDate: anchor });
    expect(applyScopedEdit(source, edited, date, 'THIS_AND_FUTURE', 'unused', now))
      .toEqual([{ ...edited, id: source.id, updatedAt: now }]);
    expect(applyScopedDelete(source, date, 'THIS_AND_FUTURE', now))
      .toEqual({ ...source, updatedAt: now, deletedAt: now });
  });

  it('ALL updates the existing series or tombstones it while preserving its recurrence rule', () => {
    expect(applyScopedEdit(original, edited, cutoff, 'ALL', 'unused', now))
      .toEqual([{ ...edited, id: original.id, updatedAt: now }]);
    expect(applyScopedDelete(original, cutoff, 'ALL', now))
      .toEqual({ ...original, updatedAt: now, deletedAt: now });
  });

  it('treats a scoped action on a one-off as an ordinary edit or delete', () => {
    const plain = deepFreeze(item());
    const none = deepFreeze(item(rule('NONE')));
    for (const source of [plain, none]) {
      const replacement = deepFreeze({ ...source, title: 'Revised' });
      expect(applyScopedEdit(source, replacement, cutoff, 'THIS_ONLY', 'unused', now))
        .toEqual([{ ...replacement, updatedAt: now }]);
      expect(applyScopedDelete(source, cutoff, 'THIS_ONLY', now))
        .toEqual({ ...source, updatedAt: now, deletedAt: now });
    }
  });
});
