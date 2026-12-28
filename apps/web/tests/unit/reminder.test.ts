import { describe, expect, it } from 'vitest';
import { createStudyItem, type ItemCompletion } from '../../src/lib/domain/model';
import { createReminderNotifier, reminderDue } from '../../src/lib/reminders/reminder';
import { buildDemoSnapshot } from '../../src/lib/demo/seed';

describe('reminderDue (Task 8.4)', () => {
  it('returns due incomplete tasks on the exact local day only', () => {
    const dueTask = createStudyItem({ id: 't1', title: 'زیست', scheduledDate: '2026-12-24', status: 'TODO' });
    const doneTask = createStudyItem({ id: 't2', title: 'شیمی', scheduledDate: '2026-12-24', status: 'DONE' });
    const futureTask = createStudyItem({ id: 't3', title: 'ریاضی', scheduledDate: '2026-12-25', status: 'TODO' });
    const inboxTask = createStudyItem({ id: 't4', title: 'آزاد', scheduledDate: null, status: 'TODO' });
    const deletedTask = createStudyItem({ id: 't5', title: 'حذف‌شده', scheduledDate: '2026-12-24', deletedAt: 10 });
    const items = [dueTask, doneTask, futureTask, inboxTask, deletedTask];
    const completions: ItemCompletion[] = [
      { itemId: 't2', occurrenceDate: 'ONCE', done: true, actualMinutes: 20, completedAt: 1, updatedAt: 1, deletedAt: null },
    ];

    const res = reminderDue({
      enabled: true,
      today: '2026-12-24',
      dismissedDate: null,
      visible: true,
      items,
      completions,
    });
    expect(res.due).toBe(true);
    expect(res.count).toBe(1);
    expect(res.items.map((i) => i.id)).toEqual(['t1']);

    // Dismissed today hides banner
    expect(reminderDue({
      enabled: true, today: '2026-12-24', dismissedDate: '2026-12-24', visible: true, items, completions,
    }).due).toBe(false);

    // Day rollover clears dismissal automatically
    expect(reminderDue({
      enabled: true, today: '2026-12-25', dismissedDate: '2026-12-24', visible: true, items, completions,
    }).due).toBe(true);

    // Disabled or hidden suppresses reminder
    expect(reminderDue({
      enabled: false, today: '2026-12-24', dismissedDate: null, visible: true, items, completions,
    }).due).toBe(false);
    expect(reminderDue({
      enabled: true, today: '2026-12-24', dismissedDate: null, visible: false, items, completions,
    }).due).toBe(false);
  });

  it('deduplicates notifications per continuous eligible episode', () => {
    const notifier = createReminderNotifier();
    expect(notifier.shouldNotify(true)).toBe(true);
    expect(notifier.shouldNotify(true)).toBe(false);
    expect(notifier.shouldNotify(false)).toBe(false);
    expect(notifier.shouldNotify(true)).toBe(true);
  });

  it('builds a deterministic isolated demo snapshot for an explicit date', () => {
    const a = buildDemoSnapshot('2026-12-24', 1000);
    const b = buildDemoSnapshot('2026-12-24', 1000);
    expect(a).toStrictEqual(b);
    expect(Object.keys(a.subjects).length).toBeGreaterThanOrEqual(2);
    expect(Object.keys(a.studyItems).length).toBeGreaterThanOrEqual(3);
  });
});
