import { expect, it } from 'vitest';
import oracle from '../fixtures/android/plan-engine-cases.json';
import { completion, daily, input, item, override, plan, today, tomorrow, yesterday } from '../fixtures/plan-input';

import * as api from '../../src/lib/domain/engine/universal-plan';

const habit = item('habit', { scheduledDate: yesterday, estimatedMinutes: 20, subjectId: 'group', recurrence: daily });
const old = item('old', { scheduledDate: yesterday, estimatedMinutes: 40, priority: 'P1' });
const moved = item('moved', { estimatedMinutes: 35, legacyTaskId: 7, planId: plan.id, phaseId: 'phase', subjectId: 'group' });
const completions = { [`habit|${yesterday}`]: completion('habit', yesterday, { actualMinutes: 12 }) };
const sample = input({
  plan, items: [habit, old, moved, { ...moved }, item('other', { planId: 'other' })], completions,
  overrides: [override(today, { customCapMinutes: 55, movedTasks: { '7': tomorrow } })],
});

it('matches Android planless and phased days with a cap, move and old recurring completion', () => {
  const cases = [[{ ...sample, plan: null, overrides: [] }, today], [sample, today], [sample, tomorrow]] as const;
  expect(cases.map(([projection, date]) => {
    const view = api.daySnapshot(projection, date);
    return view && {
      plannedMinutes: view.plannedMinutes, completedMinutes: view.completedMinutes, capMinutes: view.capMinutes,
      ids: view.items.map(({ item }) => item.id),
      overdue: api.overdueOccurrences(projection, date).map(({ item }) => item.id),
    };
  })).toEqual(oracle.days);
  expect(moved.scheduledDate).toBe(today);
});

it('matches Android cumulative minutes without double-counting occurrence completions', () => {
  expect(api.universalBurnup(sample)).toEqual(oracle.burnup);
  const two = input({ ...sample, completions: { ...completions, [`habit|${today}`]: completion('habit', today) } });
  expect(api.universalBurnup(two)?.map((day) => day.completedMinutes)).toEqual([20, 40, 40]);
  expect(api.subjectStats(two)).toEqual([
    { subjectId: 'group', plannedMinutes: 55, completedMinutes: 20, totalTasks: 2, completedTasks: 1 },
    { subjectId: null, plannedMinutes: 40, completedMinutes: 0, totalTasks: 1, completedTasks: 0 },
  ]);
});

it('deduplicates week occurrences, honors the Jalali month, and keeps one series and inbox row in ALL', () => {
  const data = input({ ...sample, items: [...sample.items, item('inbox', { scheduledDate: null }), item('archived', { isArchived: true })] });
  const week = api.timeframeOccurrences(data, 'WEEK', today);
  expect(week?.filter((x) => x.item.id === 'moved')).toHaveLength(1);
  expect(week?.filter((x) => x.item.id === 'habit').map((x) => x.occurrenceDate))
    .toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']);
  expect(api.timeframeOccurrences(data, 'MONTH', today).at(-1)?.occurrenceDate).toBe('2026-12-21');
  expect(api.timeframeOccurrences(data, 'ALL', today).map((x) => x.item.id).sort()).toEqual(['habit', 'inbox', 'moved', 'old']);
});

it('clamps negative caps, ignores tombstoned overrides, handles malformed and empty plans', () => {
  expect(api.daySnapshot(input(), today)).toEqual({ date: today, capMinutes: 240, plannedMinutes: 0, completedMinutes: 0, items: [] });
  expect(api.daySnapshot(input({ overrides: [override(today, { customCapMinutes: 45 })] }), today).capMinutes).toBe(45);
  expect(api.daySnapshot(input({ plan, overrides: [override(today, { customCapMinutes: -1 })] }), today).capMinutes).toBe(0);
  expect(api.daySnapshot(input({ plan, overrides: [override(today, { customCapMinutes: 10, deletedAt: 1 })] }), today).capMinutes).toBe(90);
  expect(api.universalBurnup(input({ plan: { ...plan, startDate: 'invalid', endDate: 'invalid' } }))).toHaveLength(14);
  expect(api.universalBurnup(input({ plan: { ...plan, startDate: tomorrow, endDate: yesterday } }))).toEqual([
    { date: tomorrow, plannedMinutes: 0, completedMinutes: 0 },
  ]);
});

it('follows legacy moves through live overrides and stops at cycles', () => {
  const movedItem = item('move', { legacyTaskId: 2 });
  const two = '2026-12-17';
  const data = input({ items: [movedItem], overrides: [override(today, { movedTasks: { '2': tomorrow } }), override(tomorrow, { movedTasks: { '2': two } })] });
  expect(api.daySnapshot(data, two).items[0]?.item).toBe(movedItem);
  const cycle = input({ ...data, overrides: [...data.overrides, override(two, { movedTasks: { '2': today } })] });
  expect(api.daySnapshot(cycle, today).items[0]?.occurrenceKey).toBe('ONCE');
});

it('sorts tied rows consistently even when input is shuffled', () => {
  const data = input({ items: [item('z'), item('a'), item('done', { status: 'DONE' }), item('priority', { priority: 'P1' })] });
  expect(api.daySnapshot(data, today).items.map(({ item }) => item.id)).toEqual(['priority', 'a', 'z', 'done']);
  expect(api.daySnapshot(input({ items: [...data.items].reverse() }), today)).toEqual(api.daySnapshot(data, today));
});
