import { expect, it } from 'vitest';
import oracle from '../fixtures/android/plan-engine-cases.json';
import { completion, daily, input, item, override, today, tomorrow, yesterday } from '../fixtures/plan-input';

import * as api from '../../src/lib/domain/engine/backlog';

it('offers only the Android choices and matches all three deterministic capacity presets', () => {
  const tasks = [item('low', { priority: 'P4' }), item('p2', { priority: 'P2' }), item('p1', { priority: 'P1' })]
    .map((task) => ({ ...task, scheduledDate: yesterday, estimatedMinutes: 45 }));
  const proposal = api.proposeBacklog(input({ items: tasks }), today);
  expect(proposal?.choices).toEqual(['MOVE', 'MARK_DONE', 'KEEP']);
  expect(proposal?.moveDates).toEqual(['15','16','17','18','19','20','21'].map((day) => `2026-12-${day}`));
  expect(Object.fromEntries(proposal?.presets.map((x) => [x.capacityMinutes, x.assignments]) ?? [])).toEqual(oracle.backlog);
  expect(api.proposeBacklog(input({ items: [...tasks].reverse() }), today)).toEqual(proposal);
  expect(tasks.every((task) => task.scheduledDate === yesterday)).toBe(true);
});

it('offers only live pending one-offs before today, respecting moved tasks', () => {
  const proposal = api.proposeBacklog(input({
    items: [
      item('overdue', { scheduledDate: yesterday }), item('done', { scheduledDate: yesterday }),
      item('habit', { scheduledDate: yesterday, recurrence: daily }), item('today'),
      item('sent', { scheduledDate: yesterday, legacyTaskId: 9 }), item('archived', { scheduledDate: yesterday, isArchived: true }),
    ],
    overrides: [override(yesterday, { movedTasks: { '9': tomorrow } })],
    completions: { 'done|ONCE': completion('done', 'ONCE') },
  }), today);
  expect(proposal?.items.map((entry) => entry.item.id)).toEqual(['overdue']);
  expect(proposal?.presets).toEqual([]);
  expect(api.proposeBacklog(input(), today)?.items).toEqual([]);
});

it('keeps zero-duration tasks today and sends oversized work to the least-loaded future day', () => {
  const data = input({ items: [
    item('a', { scheduledDate: yesterday, estimatedMinutes: 900 }),
    item('b', { scheduledDate: yesterday, estimatedMinutes: 900 }),
    item('zero', { scheduledDate: yesterday, estimatedMinutes: 0 }),
  ] });
  expect(api.proposeBacklog(data, today)?.presets[0]?.assignments).toEqual({ a: tomorrow, b: '2026-12-17', zero: today });
});
