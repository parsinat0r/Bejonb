import { describe, expect, it } from 'vitest';
import { createStudyItem } from '../../src/lib/domain/model';
import type { ItemCompletion, RecurrenceRule } from '../../src/lib/domain/model';

import { todayNextItem, visibleToday } from '../../src/routes/today/today-selectors';

const date = '2026-12-24';

function item(id: string, values: Partial<ReturnType<typeof createStudyItem>> = {}) {
  return createStudyItem({ id, title: id, scheduledDate: date, ...values });
}

function rule(values: Partial<RecurrenceRule> = {}): RecurrenceRule {
  return {
    type: 'DAILY', daysOfWeek: [], intervalDays: 1, intervalHours: null,
    dayOfMonth: null, endDate: null, skippedDates: [], ...values,
  };
}

function completion(id: string, occurrenceDate: string, values: Partial<ItemCompletion> = {}): ItemCompletion {
  return {
    itemId: id, occurrenceDate, done: true, actualMinutes: 12, completedAt: 1,
    updatedAt: 1, deletedAt: null, ...values,
  };
}

describe('Today projection', () => {
  it('shows only live, unarchived tasks scheduled on the selected local day', () => {
    const rows = visibleToday([
      item('today'), item('tomorrow', { scheduledDate: '2026-12-25' }),
      item('unscheduled', { scheduledDate: null }), item('deleted', { deletedAt: 1 }),
      item('archived', { isArchived: true }),
    ], {}, date);
    expect(rows?.pending.map(({ item }) => item.id)).toEqual(['today']);
  });

  it('splits completed tasks by occurrence key and preserves actual minutes', () => {
    const rows = visibleToday([
      item('series', { scheduledDate: '2026-12-01', recurrence: rule() }),
      item('once'), item('legacy', { status: 'DONE' }), item('tombstoned'),
    ], {
      'series|2026-12-23': completion('series', '2026-12-23'),
      'once|ONCE': completion('once', 'ONCE'),
      'tombstoned|ONCE': completion('tombstoned', 'ONCE', { deletedAt: 2 }),
    }, date);
    expect(rows?.pending.map(({ key }) => key)).toEqual(['series|2026-12-24', 'tombstoned|ONCE']);
    expect(rows?.completed.map(({ key }) => key).sort()).toEqual(['legacy|ONCE', 'once|ONCE']);
    expect(rows?.completed.find(({ item }) => item.id === 'once')?.actualMinutes).toBe(12);
  });

  it('sorts by calendar time, priority and sortOrder, leaving unscheduled times last', () => {
    const rows = visibleToday([
      item('unspecified', { priority: 'P1' }), item('afternoon', { scheduledTime: '15:00' }),
      item('low', { scheduledTime: '09:00', priority: 'P4' }),
      item('second', { scheduledTime: '09:00', priority: 'P1', sortOrder: 2 }),
      item('first', { scheduledTime: '09:00', priority: 'P1', sortOrder: 1 }),
    ], {}, date);
    expect(rows?.pending.map(({ item }) => item.id)).toEqual([
      'first', 'second', 'low', 'afternoon', 'unspecified',
    ]);
  });

  it('uses the selected day for next action and excludes completed priorities', () => {
    const next = todayNextItem([
      item('done', { priority: 'P1', status: 'DONE' }), item('next', { priority: 'P2' }),
      item('future', { scheduledDate: '2026-12-25', priority: 'P1' }),
    ], new Date('2026-12-24T09:00:00Z'), date);
    expect(next?.id).toBe('next');
  });

  it.each([
    ['before anchor', '2026-12-10', rule(), '2026-12-09', false],
    ['daily until end', date, rule({ endDate: date }), date, true],
    ['after end', date, rule({ endDate: date }), '2026-12-25', false],
    ['skip', '2026-12-01', rule({ skippedDates: [date] }), date, false],
    ['Iran weekday', '2026-12-01', rule({ type: 'WEEKDAYS' }), '2026-12-23', true],
    ['Iran weekend', '2026-12-01', rule({ type: 'WEEKDAYS' }), date, false],
    ['specific Thursday', '2026-12-01', rule({ type: 'SPECIFIC_DAYS', daysOfWeek: [4] }), date, true],
    ['weekly', '2026-12-17', rule({ type: 'WEEKLY' }), date, true],
    ['interval', '2026-12-20', rule({ type: 'INTERVAL_DAYS', intervalDays: 2 }), date, true],
    ['interval gap', '2026-12-20', rule({ type: 'INTERVAL_DAYS', intervalDays: 2 }), '2026-12-23', false],
    ['short Jalali month', '2026-03-21', rule({ type: 'MONTHLY', dayOfMonth: 31 }), '2026-12-21', true],
  ] as const)('evaluates a restored series: %s', (_, anchor, recurrence, selected, expected) => {
    expect(visibleToday([item('series', { scheduledDate: anchor, recurrence })], {}, selected)
      .pending.some(({ item }) => item.id === 'series')).toBe(expected);
  });
});
