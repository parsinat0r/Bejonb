import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openRepository, type Repository } from '../../src/lib/data/repository';
import { createStudyItem, type StudyItem } from '../../src/lib/domain/model';

import { applyTaskCommand as apply, scheduleReviewFollowUp, toggleReviewFlag, type TaskCommand as Command } from '../../src/lib/domain/engine/task-actions';

const anchor = '2026-12-24';
const next = '2026-12-25';
const rule = { type: 'DAILY', daysOfWeek: [], intervalDays: 1, intervalHours: null, dayOfMonth: null, endDate: null, skippedDates: [] } as const;

let repo: Repository;
let indexedDB: IDBFactory;
beforeEach(async () => {
  indexedDB = new IDBFactory();
  repo = await openRepository({ indexedDB, now: () => 10 });
});
afterEach(async () => {
  vi.restoreAllMocks();
  await repo.dispose();
});

function seed(recurring = true, extra: Partial<StudyItem> = {}) {
  return repo.saveItem(createStudyItem({
    id: 'original', title: 'شیمی', scheduledDate: anchor, status: 'IN_PROGRESS', ...extra,
    recurrence: recurring ? { ...rule, daysOfWeek: [], skippedDates: [] } : null,
  }));
}
function command(kind: Command['kind'], scope: Command['scope'] = 'THIS_ONLY', extras: Partial<Command> = {}): Command {
  return { kind, scope, itemId: 'original', occurrenceDate: next, nowMs: 99, ...extras };
}
function split() {
  return apply(repo, command('save', 'THIS_AND_FUTURE', { patch: { title: 'زیست' } }), () => 'new-series');
}

describe('transactions for task commands', () => {
  it('uses the occurrence key for a recurring completion and can undo the record exactly', async () => {
    await seed();
    await repo.toggleCompletion('original', anchor, true, 12);
    const before = repo.completions();
    const result = await apply(repo, command('complete'));
    expect(repo.completions()).toMatchObject({
      'original|2026-12-24': before['original|2026-12-24'],
      'original|2026-12-25': { done: true, occurrenceDate: next, updatedAt: 99 },
    });
    expect(repo.items()[0]?.status).toBe('IN_PROGRESS');
    await result.undo();
    expect(repo.completions()).toEqual(before);
  });

  it('uses ONCE and restores the exact former status and completion for a one-off', async () => {
    await seed(false);
    await repo.toggleCompletion('original', 'ONCE', false, 14);
    await repo.saveItem({ ...repo.items()[0]!, status: 'IN_PROGRESS' });
    const before = repo.items();
    const completion = repo.completions();
    const result = await apply(repo, command('complete'));
    expect(repo.items()[0]?.status).toBe('DONE');
    expect(repo.completions()['original|ONCE']).toMatchObject({ done: true, actualMinutes: 14 });
    await result.undo();
    expect(repo.items()).toEqual(before);
    expect(repo.completions()).toEqual(completion);
  });

  it('skips just one date on delete and leaves completion history attached to the original', async () => {
    await seed();
    await repo.toggleCompletion('original', anchor, true, 26);
    const completion = repo.completions();
    const result = await apply(repo, command('delete'));
    expect(repo.items()[0]?.recurrence?.skippedDates).toEqual([next]);
    expect(repo.completions()).toEqual(completion);
    await result.undo();
    expect(repo.items()[0]?.recurrence?.skippedDates).toEqual([]);
  });

  it('writes a split in one flush and restores the original and its completion keys on undo', async () => {
    await seed();
    await repo.toggleCompletion('original', anchor, true, 16);
    const before = repo.items();
    const completion = repo.completions();
    const put = vi.spyOn(IDBObjectStore.prototype, 'put');
    const result = await split();
    expect(result.affectedIds).toEqual(['original', 'new-series']);
    expect(put).toHaveBeenCalledTimes(1);
    expect(repo.items()).toEqual([
      expect.objectContaining({ id: 'original', recurrence: expect.objectContaining({ endDate: anchor }) }),
      expect.objectContaining({ id: 'new-series', scheduledDate: next, title: 'زیست' }),
    ]);
    await result.undo();
    expect(put).toHaveBeenCalledTimes(2);
    expect(repo.items()).toEqual(before);
    expect(repo.completions()).toEqual(completion);
    const reopened = await openRepository({ indexedDB });
    try { expect(reopened.items()).toEqual(before); } finally { await reopened.dispose(); }
  });

  it('replaces the original at its anchor and tombstones the same ID on delete', async () => {
    await seed();
    const id = vi.fn(() => 'unused');
    await apply(repo, command('save', 'THIS_AND_FUTURE', { occurrenceDate: anchor, patch: { title: 'زیست' } }), id);
    expect(repo.items()).toEqual([expect.objectContaining({ id: 'original', title: 'زیست' })]);
    const put = vi.spyOn(IDBObjectStore.prototype, 'put');
    await apply(repo, command('delete', 'THIS_AND_FUTURE', { occurrenceDate: anchor }));
    expect(repo.items()).toEqual([]);
    expect(put.mock.calls[0]?.[0]).toMatchObject({ studyItems: { original: { deletedAt: 99 } } });
    expect(id).not.toHaveBeenCalled();
  });

  it('creates a one-off for an occurrence edit and moves only that occurrence when snoozing', async () => {
    await seed();
    const edit = await apply(repo, command('save', 'THIS_ONLY', { patch: { title: 'زیست' } }), () => 'single');
    expect(repo.items()[1]).toMatchObject({ id: 'single', recurrence: null, scheduledDate: next });
    await edit.undo();
    await apply(repo, command('snooze', 'THIS_ONLY', { patch: { scheduledDate: '2026-12-26' } }), () => 'moved');
    expect(repo.items()).toMatchObject([
      { id: 'original', scheduledDate: anchor, recurrence: { skippedDates: [next] } },
      { id: 'moved', scheduledDate: '2026-12-26', originalDate: next, recurrence: null },
    ]);
  });

  it('preserves picked destination and transfers tracked minutes on THIS_ONLY split edit with full undo (W13)', async () => {
    await seed(true, { scheduledDate: '2026-12-20' });
    await repo.toggleCompletion('original', '2026-12-24', false, 12);
    const beforeItems = repo.items();
    const beforeCompletions = repo.completions();

    const result = await apply(
      repo,
      {
        kind: 'save',
        itemId: 'original',
        occurrenceDate: '2026-12-24',
        scope: 'THIS_ONLY',
        patch: { scheduledDate: '2026-12-26', title: 'زیست جابه‌جاشده' },
        nowMs: 99,
      },
      () => 'moved-one-off',
    );

    const moved = repo.items().find((i) => i.id === 'moved-one-off');
    const series = repo.items().find((i) => i.id === 'original');
    expect(series?.recurrence?.skippedDates).toEqual(['2026-12-24']);
    expect(moved).toMatchObject({
      scheduledDate: '2026-12-26',
      originalDate: '2026-12-24',
      title: 'زیست جابه‌جاشده',
      recurrence: null,
    });
    expect(repo.completions()['moved-one-off|ONCE']).toMatchObject({
      itemId: 'moved-one-off',
      occurrenceDate: 'ONCE',
      actualMinutes: 12,
      deletedAt: null,
    });
    expect(repo.completions()['original|2026-12-24']).toBeUndefined();

    await result.undo();
    expect(repo.items()).toEqual(beforeItems);
    expect(repo.completions()).toEqual(beforeCompletions);
  });

  it('rolls back both sides of an aborted split and leaves the repository usable', async () => {
    await seed();
    const before = repo.items();
    const originalPut = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, value, key) {
      const request = originalPut.call(this, value, key);
      request.addEventListener('success', () => this.transaction.abort());
      return request;
    });
    await expect(split()).rejects.toThrow();
    expect(repo.items()).toEqual(before);
    expect((await split()).affectedIds).toEqual(['original', 'new-series']);
  });

  it('serializes competing commands and rejects a stale inverse rather than overwriting newer edits', async () => {
    await seed();
    const first = apply(repo, command('save', 'ALL', { patch: { title: 'زیست' } }));
    const second = apply(repo, command('snooze', 'ALL', { patch: { scheduledDate: '2026-12-27' } }));
    const [older, newer] = await Promise.all([first, second]);
    expect(repo.items()[0]).toMatchObject({ title: 'زیست', scheduledDate: '2026-12-27' });
    await expect(older.undo()).rejects.toThrow();
    await newer.undo();
    await older.undo();
    expect(repo.items()[0]).toMatchObject({ title: 'شیمی', scheduledDate: anchor });
  });

  it('schedules a review follow-up task with 10-30 min clamp, single prefix, unchanged source date, no SM-2 card, and full undo (W05)', async () => {
    const source = createStudyItem({
      id: 'src',
      title: 'مرور: فصل دوم',
      subjectId: 'bio',
      scheduledDate: anchor,
      scheduledTime: '14:00',
      estimatedMinutes: 45,
      priority: 'P1',
      notes: 'مهم',
    });
    await repo.saveItem(source);

    const { followUpId, undo } = await scheduleReviewFollowUp(repo, 'src', anchor, 3, 5000, () => 'rev-1');
    expect(followUpId).toBe('rev-1');
    expect(repo.errorCards()).toHaveLength(0);

    const updatedSrc = repo.items().find((i) => i.id === 'src')!;
    const followUp = repo.items().find((i) => i.id === 'rev-1')!;
    expect(updatedSrc.isReviewItem).toBe(true);
    expect(updatedSrc.scheduledDate).toBe(anchor);
    expect(followUp).toMatchObject({
      id: 'rev-1',
      title: 'مرور: فصل دوم',
      scheduledDate: '2026-12-27',
      scheduledTime: '14:00',
      subjectId: 'bio',
      notes: 'مهم',
      estimatedMinutes: 30,
      priority: 'P4',
      recurrence: null,
    });

    await toggleReviewFlag(repo, 'src', false, 6000);
    expect(repo.items().find((i) => i.id === 'src')?.deletedAt).toBeNull();
    expect(repo.items().find((i) => i.id === 'src')?.isReviewItem).toBe(false);

    const second = await scheduleReviewFollowUp(repo, 'src', anchor, 1, 7000, () => 'rev-2');
    await second.undo();
    expect(repo.items().find((i) => i.id === 'rev-2')).toBeUndefined();
  });
});
