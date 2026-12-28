import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import type { GoalEvent, UniversalBackupSnapshot } from '../../src/lib/domain/model';
import { openDatabase } from '../../src/lib/data/db';
import { openRepository } from '../../src/lib/data/repository';
import type { Repository } from '../../src/lib/data/repository';
import { createAppState } from '../../src/lib/state/app.svelte';
import { settleFocus, startFocus } from '../../src/lib/domain/engine/focus-timer';
import { recoverFocus } from '../../src/lib/services/focus-store';

let indexedDB: IDBFactory;
let now: number;
const openRepos = new Set<Repository>();
const item = (id: string) => createStudyItem({ id, title: id, scheduledDate: '2026-12-24' });

beforeEach(() => {
  indexedDB = new IDBFactory();
  now = 100;
});

afterEach(async () => {
  vi.useRealTimers();
  for (const repo of openRepos) await repo.dispose();
  openRepos.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function openRepo(onError?: (error: unknown) => void): Promise<Repository> {
  const repo = await openRepository({ indexedDB, now: () => now, onError });
  openRepos.add(repo);
  return repo;
}

async function closeRepo(repo: Repository): Promise<void> {
  openRepos.delete(repo);
  await repo.dispose();
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode, fn: (store: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const db = await requestResult(indexedDB.open('bejonb', 1));
  try {
    const tx = db.transaction('kv', mode);
    const committed = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    const [result] = await Promise.all([fn(tx.objectStore('kv')), committed]);
    return result;
  } finally {
    db.close();
  }
}

function storedSnapshot(key = 'state'): Promise<UniversalBackupSnapshot | undefined> {
  return withStore('readonly', (store) => requestResult(store.get(key)));
}

describe('snapshot repository', () => {
  it('creates only the two expected stores and supplies fresh live preferences without writing data', async () => {
    const repo = await openRepo();
    expect(repo.items()).toEqual([]);
    expect(repo.subjects()).toEqual([]);
    expect(repo.completions()).toEqual({});
    expect(repo.activePlan()).toBeNull();
    expect(repo.preferences()).toMatchObject({
      accentPreset: 'bejonb',
      enabledOccasionCategories: [
        'IRAN_NATIONAL_ANCIENT', 'RELIGIOUS', 'WORLD_FAMOUS', 'ON_THIS_DAY_BIO',
      ],
    });

    const db = await requestResult(indexedDB.open('bejonb'));
    try {
      expect(db.version).toBe(1);
      expect(Array.from(db.objectStoreNames)).toEqual(['attachments', 'kv']);
      const tx = db.transaction(['attachments', 'kv']);
      expect(tx.objectStore('attachments').keyPath).toBe('name');
      expect(tx.objectStore('kv').keyPath).toBeNull();
      expect(await requestResult(tx.objectStore('kv').getAllKeys())).toEqual([]);
    } finally {
      db.close();
    }
  });

  it('writes one state key and restores its records after reopening', async () => {
    const repo = await openRepo();
    await repo.saveItem(item('item-a'));
    expect(await withStore('readonly', (store) => requestResult(store.getAllKeys())))
      .toEqual(['state']);
    expect((await storedSnapshot())?.studyItems['item-a']).toMatchObject({
      id: 'item-a', createdAt: 100, updatedAt: 100,
    });
    await closeRepo(repo);
    const reopened = await openRepo();
    expect(reopened.items()).toEqual([expect.objectContaining({ id: 'item-a', createdAt: 100 })]);
  });

  it('uses the stored active snapshot and applies first-run defaults to null preferences', async () => {
    await closeRepo(await openRepo());
    const demo = emptyBackup(1);
    demo.studyItems['demo-a'] = item('demo-a');
    await withStore('readwrite', (store) => {
      store.put(demo, 'demo_state');
      return requestResult(store.put({ activeSnapshot: 'demo_state' }, 'device'));
    });
    const repo = await openRepo();
    expect(repo.items().map(({ id }) => id)).toEqual(['demo-a']);
    expect(repo.preferences().accentPreset).toBe('bejonb');
    await repo.saveItem(item('demo-b'));
    expect(await storedSnapshot()).toBeUndefined();
    expect((await storedSnapshot('demo_state'))?.studyItems['demo-b']).toBeDefined();
  });

  it('completes one-offs immediately with ONCE and preserves logged minutes when undone', async () => {
    const repo = await openRepo();
    await repo.saveItem(item('item-a'));
    now = 200;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const saved = repo.toggleCompletion('item-a', '2026-12-24', true, 12);
    expect(repo.items()[0]?.status).toBe('DONE');
    expect(repo.completions()['item-a|ONCE']).toMatchObject({
      done: true, occurrenceDate: 'ONCE', actualMinutes: 12, completedAt: 200, updatedAt: 200,
    });
    expect((await storedSnapshot())?.itemCompletions).toEqual({});
    await vi.advanceTimersByTimeAsync(150);
    await saved;
    vi.useRealTimers();
    now = 201;
    await repo.toggleCompletion('item-a', 'ONCE', true);
    expect(repo.completions()['item-a|ONCE']?.completedAt).toBe(200);
    now = 300;
    await repo.toggleCompletion('item-a', 'ONCE', false);
    expect(repo.items()[0]?.status).toBe('TODO');
    expect((await storedSnapshot())?.itemCompletions['item-a|ONCE']).toMatchObject({
      done: false, actualMinutes: 12, completedAt: null, updatedAt: 300,
    });
  });

  it('keeps recurring completion dates separate without completing the series', async () => {
    const repo = await openRepo();
    const repeating = createStudyItem({
      id: 'repeat', title: 'Repeat', status: 'IN_PROGRESS',
      recurrence: { type: 'DAILY', daysOfWeek: [], intervalDays: 1, intervalHours: null,
        dayOfMonth: null, endDate: null, skippedDates: [] },
    });
    await repo.saveItem(repeating);
    await repo.toggleCompletion('repeat', '2026-12-24', true, 10);
    await repo.toggleCompletion('repeat', '2026-12-25', true, 15);
    expect(repo.items()[0]?.status).toBe('IN_PROGRESS');
    expect(repo.completions()).toMatchObject({
      'repeat|2026-12-24': { done: true, actualMinutes: 10 },
      'repeat|2026-12-25': { done: true, actualMinutes: 15 },
    });
    await expect(repo.toggleCompletion('repeat', 'ONCE', true)).rejects.toThrow(RangeError);
  });

  it('retains the first scheduled date, creation timestamp and tombstones on disk', async () => {
    const repo = await openRepo();
    await repo.saveItem(item('item-a'));
    now = 200;
    await repo.moveItem('item-a', '2026-12-28');
    await repo.moveItem('item-a', '2026-12-30');
    expect(repo.items()[0]).toMatchObject({
      originalDate: '2026-12-24', scheduledDate: '2026-12-30', createdAt: 100, updatedAt: 200,
    });
    now = 300;
    await repo.deleteItem('item-a');
    expect(repo.items()).toEqual([]);
    expect((await storedSnapshot())?.studyItems['item-a']).toMatchObject({
      createdAt: 100, deletedAt: 300, updatedAt: 300,
    });
  });

  it('updates one primary countdown and preserves existing day moves', async () => {
    await closeRepo(await openRepo());
    const existing = emptyBackup(1);
    existing.dayOverrides['2026-12-24'] = {
      localDate: '2026-12-24', movedTasks: { 3: '2026-12-28' }, customCapMinutes: null,
      updatedAt: 1, deletedAt: null,
    };
    await withStore('readwrite', (store) => requestResult(store.put(existing, 'state')));
    const repo = await openRepo();
    const goal = (id: string): GoalEvent => ({
      id, title: id, targetDate: '2027-01-01', kind: 'EXAM', isPrimaryCountdown: true,
      createdAt: 0, updatedAt: 0, deletedAt: null, planId: null, subjectId: null, notes: '',
    });
    await repo.saveGoal(goal('first'));
    now = 200;
    await Promise.all([repo.saveGoal(goal('second')), repo.updateDayCap('2026-12-24', 90)]);
    const snapshot = await storedSnapshot();
    expect(snapshot?.goalEvents).toMatchObject({
      first: { isPrimaryCountdown: false, createdAt: 100, updatedAt: 200 },
      second: { isPrimaryCountdown: true, createdAt: 200, updatedAt: 200 },
    });
    expect(repo.dayOverrides()['2026-12-24']).toMatchObject({
      movedTasks: { 3: '2026-12-28' }, customCapMinutes: 90, updatedAt: 200,
    });
  });

  it('persists the remaining records and keeps a generic session separate from completion', async () => {
    const repo = await openRepo();
    const group = {
      id: 'group', name: 'ریاضی', colorTokenIndex: 0, iconKey: 'book', dailyTargetMinutes: null,
      weeklyTargetMinutes: null, sortOrder: 0, isArchived: false, createdAt: 0, updatedAt: 0,
      deletedAt: null,
    };
    const card = {
      id: 'card', question: 'سؤال', note: '', subject: '', subjectId: 'group', attachmentName: null,
      easeFactor: 2.5, intervalDays: 1, reps: 0, dueDate: '2026-12-24', updatedAt: 0, deletedAt: null,
    };
    const mock = {
      id: 'mock', title: 'آزمون', localDate: '2026-12-24', scorePercent: 78,
      rank: null, source: 'manual', updatedAt: 0, deletedAt: null,
    };
    const session = {
      id: 'session', itemId: 'item-a', taskId: null, subject: 'ریاضی', localDate: '2026-12-24',
      durationMinutes: 12, startedAt: 1, endedAt: 2, updatedAt: 0, deletedAt: null,
    };
    await Promise.all([
      repo.saveItem(item('item-a')), repo.saveSubject(group), repo.saveErrorCard(card),
      repo.saveMockResult(mock), repo.logSession(session),
    ]);
    const visibleGroup = repo.subjects()[0]!;
    visibleGroup.name = 'external edit';
    await closeRepo(repo);
    const reopened = await openRepo();
    expect(reopened.subjects()).toEqual([{ ...group, createdAt: 100, updatedAt: 100 }]);
    expect(reopened.errorCards()).toEqual([{ ...card, updatedAt: 100 }]);
    expect(reopened.mocks()).toEqual([{ ...mock, updatedAt: 100 }]);
    expect(reopened.sessions()).toEqual([{ ...session, updatedAt: 100 }]);
    expect(reopened.completions()).toEqual({});
  });

  it('uses the Android ordering for sessions, due cards, and mock results restored out of order', async () => {
    await closeRepo(await openRepo());
    const snapshot = emptyBackup(1);
    const session = {
      id: 'old', itemId: null, taskId: null, subject: '', localDate: '2026-12-24',
      durationMinutes: 12, startedAt: 12, endedAt: 13, updatedAt: 0, deletedAt: null,
    };
    snapshot.studySessions = {
      old: session,
      new: { ...session, id: 'new', startedAt: 15, endedAt: 16 },
      deleted: { ...session, id: 'deleted', startedAt: 17, deletedAt: 20 },
    };
    const card = {
      id: 'old', question: 'سؤال', note: '', subject: '', subjectId: null, attachmentName: null,
      easeFactor: 2.5, intervalDays: 1, reps: 0, dueDate: '2026-12-24', updatedAt: 1, deletedAt: null,
    };
    snapshot.errorCards = {
      later: { ...card, id: 'later', dueDate: '2026-12-25' },
      old: card,
      new: { ...card, id: 'new', updatedAt: 2 },
    };
    const mock = {
      id: 'later', title: 'آزمون', localDate: '2026-12-25', scorePercent: 78,
      rank: null, source: 'manual', updatedAt: 0, deletedAt: null,
    };
    snapshot.mockResults = { later: mock, earlier: { ...mock, id: 'earlier', localDate: '2026-12-24' } };
    await withStore('readwrite', (store) => requestResult(store.put(snapshot, 'state')));

    const repo = await openRepo();
    expect(repo.sessions().map(({ id }) => id)).toEqual(['new', 'old']);
    expect(repo.errorCards().map(({ id }) => id)).toEqual(['new', 'old', 'later']);
    expect(repo.mocks().map(({ id }) => id)).toEqual(['earlier', 'later']);
  });

  it('batches back-to-back changes into one write 150 ms after the last mutation', async () => {
    const repo = await openRepo();
    const put = vi.spyOn(IDBObjectStore.prototype, 'put');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const first = repo.saveItem(item('item-a'));
    await vi.advanceTimersByTimeAsync(100);
    now = 200;
    const second = repo.moveItem('item-a', '2026-12-28');
    await vi.advanceTimersByTimeAsync(149);
    expect(put).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await Promise.all([first, second]);

    expect(put).toHaveBeenCalledTimes(1);
    expect((await storedSnapshot())?.studyItems['item-a']).toMatchObject({
      scheduledDate: '2026-12-28', updatedAt: 200,
    });
  });

  it('serializes immutable snapshots captured by consecutive forced flushes', async () => {
    const repo = await openRepo();
    const snapshots: UniversalBackupSnapshot[] = [];
    const put = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
      snapshots.push(value as UniversalBackupSnapshot);
      return put.call(this, value, key);
    });

    const input = item('item-a');
    const first = repo.saveItem(input);
    const firstFlush = repo.flush();
    input.tags.push('external');
    const second = repo.moveItem('item-a', '2026-12-28');
    const secondFlush = repo.flush();
    expect(snapshots).toHaveLength(0);
    await Promise.all([first, firstFlush, second, secondFlush]);
    expect(snapshots.map((s) => s.studyItems['item-a']?.scheduledDate))
      .toEqual(['2026-12-24', '2026-12-28']);
    expect(snapshots.map((s) => s.studyItems['item-a']?.tags)).toEqual([[], []]);
  });

  it.each(['visibilitychange', 'pagehide'])('force-flushes on %s and removes listeners on disposal', async (event) => {
    const document = Object.assign(new EventTarget(), { visibilityState: 'visible' });
    const window = new EventTarget();
    vi.stubGlobal('document', document);
    vi.stubGlobal('window', window);
    const target = event === 'visibilitychange' ? document : window;
    const remove = vi.spyOn(target, 'removeEventListener');
    const repo = await openRepo();
    const put = vi.spyOn(IDBObjectStore.prototype, 'put');
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

    const saved = repo.saveItem(item('item-a'));
    document.dispatchEvent(new Event('visibilitychange'));
    await Promise.resolve();
    expect(put).not.toHaveBeenCalled();
    document.visibilityState = 'hidden';
    target.dispatchEvent(new Event(event));
    await saved;
    expect(put).toHaveBeenCalledTimes(1);
    expect((await storedSnapshot())?.studyItems['item-a']).toBeDefined();
    await closeRepo(repo);
    expect(remove).toHaveBeenCalledWith(event, expect.any(Function));
  });

  it('rejects on transaction abort, calls the error hook, and allows explicit retry', async () => {
    const onError = vi.fn();
    const repo = await openRepo(onError);
    const realPut = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, value, key) {
      const request = realPut.call(this, value, key);
      request.addEventListener('success', () => this.transaction.abort());
      return request;
    });
    const saving = repo.saveItem(item('item-a'));
    const flushing = repo.flush();
    await expect(Promise.all([saving, flushing])).rejects.toMatchObject({ name: 'AbortError' });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(await storedSnapshot()).toBeUndefined();
    expect(repo.items().map(({ id }) => id)).toEqual(['item-a']);
    await repo.flush();
    await repo.saveItem(item('item-b'));
    expect(Object.keys((await storedSnapshot())?.studyItems ?? {})).toEqual(['item-a', 'item-b']);
  });

  it('rolls back a failed Today creation before the next write', async () => {
    const repo = await openRepo();
    const realPut = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, value, key) {
      const request = realPut.call(this, value, key);
      request.addEventListener('success', () => this.transaction.abort());
      return request;
    });
    await expect(repo.saveItem(item('failed'), { rollbackOnFailure: true })).rejects.toMatchObject({ name: 'AbortError' });
    expect(repo.items()).toEqual([]);
    await repo.saveItem(item('next'));
    expect(Object.keys((await storedSnapshot())!.studyItems)).toEqual(['next']);
  });

  it('restores a prior one-off status and completion without dropping newly recorded minutes', async () => {
    const repo = await openRepo();
    await repo.saveItem({ ...item('item-a'), status: 'IN_PROGRESS' });
    await repo.toggleCompletion('item-a', 'ONCE', false, 12);
    await repo.saveItem({ ...repo.items()[0]!, status: 'IN_PROGRESS' });
    const previous = repo.completions()['item-a|ONCE']!;
    await repo.toggleCompletion('item-a', 'ONCE', true, 5);
    await repo.restoreCompletion('item-a', 'ONCE', 'IN_PROGRESS', previous);
    const persisted = (await storedSnapshot())!;
    expect(persisted.studyItems['item-a']?.status).toBe('IN_PROGRESS');
    expect(persisted.itemCompletions['item-a|ONCE']).toMatchObject({
      done: false, actualMinutes: 17, completedAt: null, deletedAt: null,
    });
  });

  it('requests persistent storage once after the first commit without waiting for the result', async () => {
    const persist = vi.fn(() => new Promise<boolean>(() => {}));
    vi.stubGlobal('navigator', { storage: { persist } });
    const repo = await openRepo();
    const saving = repo.saveItem(item('item-a'));
    expect(persist).not.toHaveBeenCalled();
    await repo.flush();
    await saving;
    expect(persist).toHaveBeenCalledTimes(1);
    await repo.saveItem(item('item-b'));
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('exposes loaded and optimistic repository data through the app state facade', async () => {
    const app = createAppState({ indexedDB, now: () => now });
    expect(app.items).toEqual([]);
    expect(app.repository).toBeNull();
    const firstBoot = app.boot();
    expect(app.boot()).toBe(firstBoot);
    const repo = await firstBoot;
    openRepos.add(repo);
    expect(app.repository).toBe(repo);
    const saving = repo.saveItem(item('item-a'));
    expect(app.items.map(({ id }) => id)).toEqual(['item-a']);
    await saving;
  });

  it('reads legacy bare snapshots and commits unlinked Pomodoro across midnight without completions (W01)', async () => {
    const db = await openDatabase(indexedDB);
    const bare = emptyBackup(now);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(bare, 'state');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();

    const repo = await openRepo();
    expect(repo.activeFocus()).toBeNull();

    const startedAt = Date.parse('2026-12-25T20:25:00Z'); // 23:55 Asia/Tehran
    const record = startFocus({
      sessionId: 'free-night',
      itemId: null,
      occurrenceDate: null,
      occurrenceKey: null,
      localDate: '2026-12-25',
      title: 'مطالعه آزاد پومودورو',
      config: { mode: 'POMODORO', workMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, totalRounds: 4 },
      plannedMinutes: 25,
      now: startedAt,
    });
    await repo.setActiveFocus(record);
    await repo.dispose();
    openRepos.delete(repo);

    // Reload across midnight and recover settled work.
    const reloaded = await openRepo();
    const recovery = await recoverFocus(reloaded, startedAt + 25 * 60_000 + 10_000);
    expect(recovery.kind).toBe('settled');
    expect(reloaded.sessions()).toHaveLength(1);
    expect(reloaded.sessions()[0]).toMatchObject({
      id: 'focus_free-night_r1_WORK',
      itemId: null,
      localDate: '2026-12-25',
      durationMinutes: 25,
    });
    expect(Object.keys((await storedSnapshot())!.itemCompletions)).toHaveLength(0);

    // Replaying settlement does not duplicate session log.
    const replay = await recoverFocus(reloaded, startedAt + 30 * 60_000);
    expect(replay.kind).toBe('already-settled');
    expect(reloaded.sessions()).toHaveLength(1);
  });

  it('atomically commits linked focus log and actualMinutes, rolls back on abort, and retries once', async () => {
    const repo = await openRepo();
    await repo.saveItem(item('item-a'));
    const record = startFocus({
      sessionId: 'linked-1',
      itemId: 'item-a',
      occurrenceDate: '2026-12-24',
      occurrenceKey: 'ONCE',
      localDate: '2026-12-25',
      title: 'زیست',
      config: { mode: 'SINGLE' },
      plannedMinutes: 25,
      now: Date.parse('2026-12-25T20:25:00Z'),
    });
    const settled = settleFocus(record, Date.parse('2026-12-25T20:50:00Z')).record;
    const realPut = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, value, key) {
      const request = realPut.call(this, value, key);
      request.addEventListener('success', () => this.transaction.abort());
      return request;
    });
    await expect(repo.commitFocus(settled, { nextFocus: settled, logWork: true, subject: 'عمومی' }))
      .rejects.toMatchObject({ name: 'AbortError' });
    expect(repo.sessions()).toHaveLength(0);
    expect(repo.completions()['item-a|ONCE']?.actualMinutes ?? null).toBeNull();

    // Retry succeeds once and a duplicate call does not double-increment actualMinutes.
    await repo.commitFocus(settled, { nextFocus: settled, logWork: true, subject: 'عمومی' });
    await repo.commitFocus(settled, { nextFocus: settled, logWork: true, subject: 'عمومی' });
    expect(repo.sessions()).toHaveLength(1);
    expect(repo.completions()['item-a|ONCE']?.actualMinutes).toBe(25);
    expect(repo.completions()['item-a|ONCE']?.done).toBe(false);
  });

  it('clears only an invalid activeFocus record on recovery without touching snapshot data', async () => {
    const repo = await openRepo();
    await repo.saveItem(item('keep-me'));
    await repo.setActiveFocus({ sessionId: 'bad', itemId: 'only-one' } as never);
    const outcome = await recoverFocus(repo, now);
    expect(outcome.kind).toBe('invalid');
    expect(repo.activeFocus()).toBeNull();
    expect(repo.items().map(({ id }) => id)).toEqual(['keep-me']);
  });

  it('keeps command module imports off the eager repository path and serializes delayed commits', async () => {
    const { readFileSync } = await import('node:fs');
    const repoSource = readFileSync('src/lib/data/repository.ts', 'utf8');
    expect(repoSource).not.toMatch(/^import (?!type ).*engine\/focus-timer/m);
    expect(repoSource).not.toMatch(/^import (?!type ).*engine\/sm2/m);

    const repo = await openRepo();
    await repo.saveItem(item('item-a'));
    const record = startFocus({
      sessionId: 'ordered-1',
      itemId: 'item-a',
      occurrenceDate: '2026-12-24',
      occurrenceKey: 'ONCE',
      localDate: '2026-12-24',
      title: 'زیست',
      config: { mode: 'SINGLE' },
      plannedMinutes: 25,
      now: Date.parse('2026-12-24T09:00:00Z'),
    });
    const settled = settleFocus(record, Date.parse('2026-12-24T09:25:00Z')).record;
    const p1 = repo.commitFocus(settled, { nextFocus: settled, logWork: true, subject: 'عمومی' });
    const p2 = repo.commitFocus(settled, { nextFocus: null, logWork: true, subject: 'عمومی' });
    const [r1, r2] = await Promise.all([p1, p2]);
    expect([r1, r2]).toEqual([true, false]);
    expect(repo.activeFocus()).toBeNull();
    expect(repo.sessions()).toHaveLength(1);
  });
});
