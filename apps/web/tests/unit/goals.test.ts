import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { openRepository, type Repository } from '../../src/lib/data/repository';
import { createStudyItem, type GoalEvent, type Subject } from '../../src/lib/domain/model';

import * as api from '../../src/lib/domain/engine/goal-selectors';

const subject: Subject = { id: 'sub-existing', name: 'زیست', colorTokenIndex: 1, iconKey: 'book', dailyTargetMinutes: null, weeklyTargetMinutes: null, sortOrder: 1, isArchived: false, deletedAt: null, createdAt: 123, updatedAt: 123 };
const goal: GoalEvent = { id: 'goal-existing', planId: null, subjectId: null, title: 'آزمون', kind: 'EXAM', targetDate: '2026-12-26', notes: '', isPrimaryCountdown: true, createdAt: 123, updatedAt: 123, deletedAt: null };
let repo: Repository;
beforeEach(async () => { repo = await openRepository({ indexedDB: new IDBFactory(), now: () => 456 }); });
afterEach(async () => { await repo.dispose(); });

it('lists active groups in sort order then creation order', async () => {
  await repo.saveSubject(subject);
  await repo.saveSubject({ ...subject, id: 'first', sortOrder: 0 });
  await repo.saveSubject({ ...subject, id: 'older', createdAt: 1 });
  await repo.saveSubject({ ...subject, id: 'archived', isArchived: true });
  await repo.saveSubject({ ...subject, id: 'deleted', deletedAt: 2 });
  expect(api.activeSubjects(repo).map(({ id }) => id)).toEqual(['first', 'older', subject.id]);
});

it('counts local days before, on and after a goal', () => {
  expect(['2026-12-25', '2026-12-26', '2026-12-27'].map((today) => api.daysUntilGoal(goal, today)))
    .toEqual([1, 0, -1]);
});

it('switches the only primary and clears the countdown after deletion', async () => {
  await repo.saveGoal(goal);
  const second = await api.applyGoal(repo, { ...goal, id: 'second', targetDate: '2026-12-25' });
  expect(api.activeGoals(repo).map(({ id }) => id)).toEqual(['second', goal.id]);
  expect(api.activeGoals(repo).filter((entry) => entry.isPrimaryCountdown)).toHaveLength(1);
  expect(api.primaryGoal(repo)?.id).toBe('second');
  await repo.saveGoal({ ...second, deletedAt: 450 });
  expect(api.primaryGoal(repo)).toBeNull();
});

it('keeps subject identity and creation time, and leaves task pointers after deletion', async () => {
  await repo.saveSubject(subject);
  const renamed = await api.applySubject(repo, { ...subject, name: ' زیست‌شناسی ' });
  expect(renamed).toMatchObject({ name: 'زیست‌شناسی', createdAt: 123, id: subject.id });
  await repo.saveItem(createStudyItem({ id: 'task', title: 'مرور', subjectId: subject.id }));
  await repo.saveSubject({ ...renamed, deletedAt: 450 });
  expect(api.activeSubjects(repo)).toEqual([]);
  expect(repo.items()[0]?.subjectId).toBe(subject.id);
});

it('restores the previous primary and group list after an aborted save', async () => {
  await repo.saveGoal(goal);
  const put = IDBObjectStore.prototype.put;
  const abortNext = () => vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementationOnce(function (this: IDBObjectStore, value, key) {
    const request = put.call(this, value, key);
    request.addEventListener('success', () => this.transaction.abort());
    return request;
  });
  const spy = abortNext();
  try {
    await expect(api.applyGoal(repo, { ...goal, id: 'new-primary' })).rejects.toThrow();
    expect(api.primaryGoal(repo)?.id).toBe(goal.id);
    abortNext();
    await expect(api.applySubject(repo, subject)).rejects.toThrow();
    expect(api.activeSubjects(repo)).toEqual([]);
  } finally { spy.mockRestore(); }
});
