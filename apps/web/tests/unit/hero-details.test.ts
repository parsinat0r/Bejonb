import { describe, expect, it } from 'vitest';
import { createStudyItem } from '../../src/lib/domain/model';
import { buildHeroDetails } from '../../src/routes/today/hero-details';
import type { TodayOccurrence } from '../../src/routes/today/today-selectors';

const occ = (id: string, subjectId: string | null, priority: 'P1' | 'P2' | 'P3' | 'P4', minutes: number, done: boolean): TodayOccurrence => ({
  item: createStudyItem({ id, title: id, subjectId, priority, estimatedMinutes: minutes, scheduledDate: '2026-12-24' }),
  key: `${id}|ONCE`,
  occurrence: 'ONCE',
  completion: null,
  done,
  actualMinutes: null,
});

describe('buildHeroDetails (R08)', () => {
  it('computes done/remaining minutes, P1 essential totals, and per-group breakdown with عمومی fallback', () => {
    const groups = [{ id: 'bio', name: 'زیست' }];
    const rows = [
      occ('a', 'bio', 'P1', 30, false),
      occ('b', 'bio', 'P2', 30, false),
      occ('c', 'bio', 'P3', 30, true),
      occ('d', null, 'P1', 20, true),
    ];
    const d = buildHeroDetails(rows, groups);
    expect(d.totalMinutes).toBe(110);
    expect(d.doneMinutes).toBe(50);
    expect(d.remainingMinutes).toBe(60);
    expect(d.p1TotalMinutes).toBe(50);
    expect(d.p1DoneMinutes).toBe(20);
    expect(d.p1RemainingMinutes).toBe(30);
    expect(d.p1Count).toBe(2);
    expect(d.groups).toEqual([
      { id: 'bio', name: 'زیست', totalMinutes: 90, doneMinutes: 30, remainingMinutes: 60, count: 3, doneCount: 1 },
      { id: '__general__', name: 'عمومی', totalMinutes: 20, doneMinutes: 20, remainingMinutes: 0, count: 1, doneCount: 1 },
    ]);
  });

  it('handles zero tasks cleanly without negative remainders', () => {
    const d = buildHeroDetails([], []);
    expect(d.totalMinutes).toBe(0);
    expect(d.remainingMinutes).toBe(0);
    expect(d.p1Count).toBe(0);
    expect(d.groups).toEqual([]);
  });
});
