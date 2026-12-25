import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ErrorCard } from '../../src/lib/domain/model';
import { openRepository, type Repository } from '../../src/lib/data/repository';
import { createReviewNotifier } from '../../src/lib/services/review-notifier';

let indexedDB: IDBFactory;
let now = 1000;
const openRepos = new Set<Repository>();

function card(id: string, dueDate = '2026-12-24'): ErrorCard {
  return {
    id,
    subject: 'زیست',
    question: `سوال ${id}`,
    note: `پاسخ ${id}`,
    attachmentName: null,
    easeFactor: 2.5,
    intervalDays: 0,
    reps: 0,
    dueDate,
    updatedAt: now,
    deletedAt: null,
    subjectId: null,
  };
}

beforeEach(() => { indexedDB = new IDBFactory(); now = 1000; });
afterEach(async () => {
  for (const r of openRepos) await r.dispose();
  openRepos.clear();
  vi.restoreAllMocks();
});

async function openRepo() {
  const repo = await openRepository({ indexedDB, now: () => now });
  openRepos.add(repo);
  return repo;
}

describe('repository.reviewErrorCard (Task 6.2)', () => {
  it('grades once per card, anchors on today, and ignores duplicate deleted cards', async () => {
    const repo = await openRepo();
    await repo.saveErrorCard(card('c1', '2026-12-01'));
    now = 2000;
    const first = await repo.reviewErrorCard('c1', 'GOOD', '2026-12-24');
    expect(first).toMatchObject({ id: 'c1', reps: 1, intervalDays: 1, dueDate: '2026-12-25', updatedAt: 2000 });

    await repo.saveErrorCard({ ...first!, deletedAt: 3000 });
    expect(await repo.reviewErrorCard('c1', 'GOOD', '2026-12-24')).toBeNull();
  });
});

describe('createReviewNotifier (Task 6.2)', () => {
  it('notifies once per eligible episode only when enabled, visible, due > 0, and granted', async () => {
    const send = vi.fn(async () => true);
    const notifier = createReviewNotifier({ send });

    await notifier.evaluate({ enabled: false, visible: true, dueCount: 2, permission: 'granted' });
    await notifier.evaluate({ enabled: true, visible: false, dueCount: 2, permission: 'granted' });
    await notifier.evaluate({ enabled: true, visible: true, dueCount: 0, permission: 'granted' });
    await notifier.evaluate({ enabled: true, visible: true, dueCount: 2, permission: 'denied' });
    await notifier.evaluate({ enabled: true, visible: true, dueCount: 2, permission: 'unsupported' });
    expect(send).not.toHaveBeenCalled();

    await notifier.evaluate({ enabled: true, visible: true, dueCount: 2, permission: 'granted' });
    await notifier.evaluate({ enabled: true, visible: true, dueCount: 2, permission: 'granted' });
    expect(send).toHaveBeenCalledTimes(1);

    // Episode resets when due drops to zero, then fires again when new due cards appear.
    await notifier.evaluate({ enabled: true, visible: true, dueCount: 0, permission: 'granted' });
    await notifier.evaluate({ enabled: true, visible: true, dueCount: 1, permission: 'granted' });
    expect(send).toHaveBeenCalledTimes(2);
  });
});
