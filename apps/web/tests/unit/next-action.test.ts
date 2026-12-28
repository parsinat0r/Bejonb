import { expect, it } from 'vitest';
import oracle from '../fixtures/android/plan-engine-cases.json';
import { completion, daily, input, item, today, tomorrow, yesterday } from '../fixtures/plan-input';

import * as api from '../../src/lib/domain/engine/next-action';
const now = new Date(2026, 11, 15, 10).getTime();

it('selects the same actionable timed item as Android before untimed priorities', () => {
  const items = [item('untimed', { priority: 'P2' }), item('ready', { scheduledTime: '09:30' }), item('future', { scheduledTime: '18:00', priority: 'P1' })];
  expect(api.selectNextAction(input({ items }), now)?.item.id).toBe(oracle.next[0]);
  expect(api.selectNextAction(input({ items: [items[0]!, items[2]!] }), now)?.item.id).toBe(oracle.next[1]);
});

it('ranks overdue, then in-progress, then today, without piling up old recurring dates', () => {
  const overdue = item('overdue', { scheduledDate: yesterday });
  const current = item('started', { status: 'IN_PROGRESS' });
  const essential = item('important', { priority: 'P1' });
  const habit = item('habit', { scheduledDate: yesterday, recurrence: daily });
  expect(api.selectNextAction(input({ items: [habit, current, essential, overdue] }), now)?.item.id).toBe('overdue');
  expect(api.selectNextAction(input({ items: [habit, current, essential] }), now)?.item.id).toBe('started');
  expect(api.selectNextAction(input({ items: [habit, essential] }), now)?.item.id).toBe('important');
});

it('skips future, done, inactive and blocked candidates, and returns null for an empty projection', () => {
  const prerequisites = item('dep', { scheduledDate: tomorrow });
  const blocked = item('blocked', { deps: ['dep'], priority: 'P1' });
  const data = input({ items: [
    blocked, prerequisites, item('done', { status: 'DONE' }), item('future-time', { scheduledTime: '10:01' }),
    item('archived', { isArchived: true }), item('deleted', { deletedAt: 1 }),
  ] });
  expect(api.selectNextAction(data, now)).toBeNull();
  expect(api.selectNextAction(input(), now)).toBeNull();
  expect(api.selectNextAction(input({ items: data.items, completions: { 'dep|ONCE': completion('dep', 'ONCE') } }), now)?.item.id).toBe('blocked');
});

it('breaks priority ties by order, creation time and stable ID', () => {
  const tie = (id: string, extra = {}) => item(id, { priority: 'P3', ...extra });
  const items = [tie('z'), tie('a'), tie('old', { createdAt: 1 }), tie('manual', { sortOrder: -1 }), item('low', { priority: 'P4', sortOrder: -2 })];
  expect(api.selectNextAction(input({ items }), now)?.item.id).toBe('manual');
  expect(api.selectNextAction(input({ items: items.slice(0, 3).reverse() }), now)?.item.id).toBe('a');
  expect(api.selectNextAction(input({ items: [item('now', { scheduledTime: '10:00' })] }), now)?.occurrenceDate).toBe(today);
});

it('resolves a legacy completed dependency outside the selected Today agenda', () => {
  const prerequisite = item('done', { scheduledDate: yesterday, status: 'DONE' });
  const candidate = item('next', { deps: ['done'] });
  expect(api.selectTodayAction([candidate], {}, today, new Date(now), [candidate, prerequisite])?.item.id).toBe('next');
  expect(api.selectTodayAction([candidate], {}, tomorrow, new Date(now), [candidate, prerequisite])).toBeNull();
});
