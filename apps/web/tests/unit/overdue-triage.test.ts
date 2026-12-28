import { IDBFactory } from 'fake-indexeddb';
import { afterEach, describe, expect, it } from 'vitest';
import { openRepository, type Repository } from '../../src/lib/data/repository';
import { applyBatchMove, overdueCandidates } from '../../src/lib/domain/engine/overdue-triage';
import { applyTaskCommand } from '../../src/lib/domain/engine/task-actions';
import { daily, input, item, override, today, tomorrow, yesterday } from '../fixtures/plan-input';
import { addDays } from '../../src/lib/domain/date/gregorian';

const day2 = addDays(today, 2);
const window = Array.from({ length: 7 }, (_, index) => addDays(today, index));
const atCap = (cap: number) => window.map((localDate) => override(localDate, { customCapMinutes: cap }));
const move = (itemId: string, fromDate = yesterday, toDate = tomorrow) =>
  ({ itemId, fromDate, toDate, scope: 'ALL' as const });

describe('Plan recovery proposals', () => {
  it('uses the effective overdue date and omits future, done, archived, deleted and overdue series', () => {
    const rows = [
      item('moved', { scheduledDate: '2026-12-13', legacyTaskId: 7, estimatedMinutes: 20 }),
      item('future', { scheduledDate: tomorrow }),
      item('done', { scheduledDate: yesterday, status: 'DONE' }),
      item('archived', { scheduledDate: yesterday, isArchived: true }),
      item('deleted', { scheduledDate: yesterday, deletedAt: 1 }),
      item('series', { scheduledDate: yesterday, recurrence: daily, estimatedMinutes: 20 }),
    ];
    expect(overdueCandidates(input({
      items: rows,
      overrides: [override('2026-12-13', { movedTasks: { 7: yesterday } })],
    }), today)).toEqual([
      { itemId: 'moved', occurrenceDate: yesterday, reason: 'OVERDUE', suggestedDate: today },
    ]);
  });

  it('does not triage a day exactly at cap and reserves existing loads before assigning overdue tasks', () => {
    expect(overdueCandidates(input({
      items: [item('full', { estimatedMinutes: 30 }), item('old', { scheduledDate: yesterday, estimatedMinutes: 25 })],
      overrides: atCap(30),
    }), today)).toEqual([{ itemId: 'old', occurrenceDate: yesterday, reason: 'OVERDUE', suggestedDate: tomorrow }]);
  });

  it('keeps done work in the cap and proposes the lowest priority overflow once per series', () => {
    const rows = [
      item('done', { status: 'DONE', estimatedMinutes: 10 }),
      item('keep', { priority: 'P1', estimatedMinutes: 20 }),
      item('series', { scheduledDate: yesterday, recurrence: daily, estimatedMinutes: 20, priority: 'P4' }),
      item('old', { scheduledDate: yesterday, estimatedMinutes: 15, priority: 'P2' }),
    ];
    expect(overdueCandidates(input({ items: rows, overrides: atCap(30) }), today)).toEqual([
      { itemId: 'old', occurrenceDate: yesterday, reason: 'OVERDUE', suggestedDate: null },
      { itemId: 'series', occurrenceDate: today, reason: 'CAPACITY', suggestedDate: null },
    ]);
  });

  it('returns no forced move if none fits and accounts for earlier proposals on the same future day', () => {
    const rows = [
      item('a', { scheduledDate: yesterday, estimatedMinutes: 35, priority: 'P1' }),
      item('b', { scheduledDate: yesterday, estimatedMinutes: 30, priority: 'P2' }),
      item('oversize', { scheduledDate: yesterday, estimatedMinutes: 500, priority: 'P3' }),
    ];
    expect(overdueCandidates(input({
      items: rows, overrides: [...atCap(45).slice(1), override(today, { customCapMinutes: 0 })],
    }), today).map(({ suggestedDate }) => suggestedDate)).toEqual([tomorrow, day2, null]);
  });
});

describe('atomic Plan moves', () => {
  const repos: Repository[] = [];
  async function open(db = new IDBFactory()) {
    const repo = await openRepository({ indexedDB: db });
    repos.push(repo);
    return repo;
  }
  afterEach(async () => { await Promise.all(repos.splice(0).map((repo) => repo.dispose())); });

  it('moves two one-offs with one undo, including an inbox item, and preserves unrelated completions', async () => {
    const repo = await open();
    await Promise.all([
      repo.saveItem(item('a', { scheduledDate: yesterday })),
      repo.saveItem(item('b', { scheduledDate: null })),
      repo.saveItem(item('other')),
    ]);
    await repo.toggleCompletion('other', today, true, 12);
    const before = repo.items();
    const completion = repo.completions();
    const { undo } = await applyBatchMove(repo, [move('a'), move('b', '')]);
    expect(repo.items().filter(({ id }) => id !== 'other').map(({ scheduledDate }) => scheduledDate)).toEqual([tomorrow, tomorrow]);
    expect(repo.completions()).toEqual(completion);
    await undo();
    expect(repo.items()).toEqual(before);
    expect(repo.completions()).toEqual(completion);
  });

  it('rejects a stale date after seeing a valid move without writing either row', async () => {
    const repo = await open();
    await repo.saveItem(item('a', { scheduledDate: yesterday }));
    await repo.saveItem(item('b', { scheduledDate: today }));
    const before = repo.items();
    await expect(applyBatchMove(repo, [move('a'), move('b')])).rejects.toThrow();
    expect(repo.items()).toEqual(before);
  });

  it('moves one recurring occurrence with its completion, then undoes the split without touching its neighbour', async () => {
    const repo = await open();
    await repo.saveItem(item('series', { scheduledDate: yesterday, recurrence: daily }));
    for (const occurrenceDate of [yesterday, today]) {
      await applyTaskCommand(repo, { itemId: 'series', occurrenceDate, kind: 'complete', scope: 'THIS_ONLY', nowMs: 1 });
    }
    const before = repo.completions();
    const { undo } = await applyBatchMove(repo, [{ ...move('series', today), scope: 'THIS_ONLY' }], () => 'split');
    expect(repo.items().find(({ id }) => id === 'split')).toMatchObject({ scheduledDate: tomorrow, recurrence: null });
    expect(repo.items().find(({ id }) => id === 'series')?.recurrence?.skippedDates).toEqual([today]);
    expect(repo.completions()['split|ONCE']).toMatchObject({ itemId: 'split', occurrenceDate: 'ONCE', done: true });
    expect(repo.completions()['series|' + yesterday]).toEqual(before['series|' + yesterday]);
    expect(repo.completions()['series|' + today]).toBeUndefined();
    await undo();
    expect(repo.completions()).toEqual(before);
    expect(repo.items().map(({ id }) => id)).toEqual(['series']);
  });

  it('splits future scope after the anchor and replaces at the anchor', async () => {
    const repo = await open();
    await repo.saveItem(item('series', { scheduledDate: yesterday, recurrence: daily }));
    const { undo } = await applyBatchMove(repo, [{ ...move('series', today), scope: 'THIS_AND_FUTURE' }], () => 'next');
    expect(repo.items().find(({ id }) => id === 'series')?.recurrence?.endDate).toBe(yesterday);
    expect(repo.items().find(({ id }) => id === 'next')?.scheduledDate).toBe(tomorrow);
    await undo();
    await applyBatchMove(repo, [{ ...move('series'), scope: 'THIS_AND_FUTURE' }], () => 'unused');
    expect(repo.items().map(({ id, scheduledDate }) => [id, scheduledDate])).toEqual([['series', tomorrow]]);
  });

  it('rejects a broad scope that would orphan tracked work or a repeated selection of one series', async () => {
    const repo = await open();
    await repo.saveItem(item('series', { scheduledDate: yesterday, recurrence: daily }));
    await applyTaskCommand(repo, { itemId: 'series', occurrenceDate: today, kind: 'complete', scope: 'THIS_ONLY', nowMs: 1 });
    await expect(applyBatchMove(repo, [{ ...move('series'), scope: 'THIS_AND_FUTURE' }])).rejects.toThrow();
    await expect(applyBatchMove(repo, [
      { ...move('series'), scope: 'THIS_ONLY' }, { ...move('series', today), scope: 'THIS_ONLY' },
    ])).rejects.toThrow();
    expect(repo.items()[0]?.recurrence?.skippedDates).toEqual([]);
    expect(repo.completions()['series|' + today]?.done).toBe(true);
  });

  it('rejects stale undo atomically, including after reload', async () => {
    const db = new IDBFactory();
    const repo = await open(db);
    await repo.saveItem(item('a', { scheduledDate: yesterday }));
    await repo.saveItem(item('b', { scheduledDate: yesterday }));
    const { undo } = await applyBatchMove(repo, [move('a'), move('b')]);
    await repo.saveItem({ ...repo.items().find(({ id }) => id === 'b')!, title: 'newer' });
    await expect(undo()).rejects.toThrow();
    expect(repo.items().find(({ id }) => id === 'a')?.scheduledDate).toBe(tomorrow);
    await repo.dispose();
    const reloaded = await open(db);
    await expect(undo()).rejects.toThrow();
    expect(reloaded.items().find(({ id }) => id === 'b')).toMatchObject({ title: 'newer', scheduledDate: tomorrow });
  });
});
