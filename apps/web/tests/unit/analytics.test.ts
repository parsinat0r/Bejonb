import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { openRepository } from '../../src/lib/data/repository';
import { createStudyItem, type ItemCompletion, type MockResult, type StudySession, type Subject } from '../../src/lib/domain/model';
import { analyzeWeek } from '../../src/lib/domain/engine/weekly-insight';
import { computeRhythm, computeUniversalRhythm } from '../../src/lib/domain/engine/study-rhythm';
import { mockResultsSummary, subjectProgress } from '../../src/lib/domain/engine/analytics';
import { localDateTimeToEpoch } from '../../src/lib/domain/date/gregorian';
import fixture from '../fixtures/android/analytics-cases.json';

const ZONE = fixture.timeZone;

function sess(id: string, localDate: string, time: string, durationMinutes: number, deletedAt: number | null = null): StudySession {
  const startedAt = localDateTimeToEpoch(localDate, time, ZONE)!;
  return {
    id,
    taskId: null,
    subject: 'Work',
    localDate,
    durationMinutes,
    startedAt,
    endedAt: startedAt + durationMinutes * 60_000,
    updatedAt: startedAt,
    deletedAt,
    itemId: null,
  };
}

function comp(itemId: string, occurrenceDate: string, done = true, completedAt: number | null = null): ItemCompletion {
  return {
    itemId,
    occurrenceDate,
    done,
    actualMinutes: null,
    completedAt,
    updatedAt: completedAt ?? 1,
    deletedAt: null,
  };
}

describe('analyzeWeek (WeeklyInsightEngine port)', () => {
  it('returns zero insights for sparse data while keeping real totals', () => {
    const result = analyzeWeek(
      [sess('1', '2026-12-12', '09:15', 25), sess('2', '2026-12-13', '10:15', 30)],
      fixture.weekStart,
      fixture.weekEnd,
      ZONE,
    );
    expect(result).toEqual({
      totalFocusMinutes: 55,
      validSessionCount: 2,
      activeDaysCount: 2,
      insights: [],
    });
  });

  it('produces peak focus window and median from sufficient multi-day sessions and ignores <5m or deleted', () => {
    const sessions = [
      sess('1', '2026-12-12', '09:15', 25),
      sess('2', '2026-12-12', '10:15', 30),
      sess('3', '2026-12-13', '09:15', 25),
      sess('4', '2026-12-14', '14:15', 40),
      sess('5', '2026-12-15', '09:15', 30),
      sess('tiny', '2026-12-15', '22:15', 2),
      sess('del', '2026-12-15', '09:15', 90, 999),
      sess('outside', '2026-12-19', '09:15', 60),
    ];
    const result = analyzeWeek(sessions, fixture.weekStart, fixture.weekEnd, ZONE);
    expect(result.totalFocusMinutes).toBe(150);
    expect(result.validSessionCount).toBe(5);
    expect(result.activeDaysCount).toBe(4);
    expect(result.insights).toEqual([
      { kind: 'PeakFocusWindow', startHour: 8, endHour: 10, sessionCount: 3 },
      { kind: 'TypicalSessionLength', medianMinutes: 30, sessionCount: 5 },
    ]);
  });

  it('emits MostActiveDay when no bucket repeats and honors Tehran hour near midnight', () => {
    const sessions = [
      sess('1', '2026-12-12', '06:15', 20),
      sess('2', '2026-12-13', '10:15', 20),
      sess('3', '2026-12-14', '14:15', 20),
      sess('4', '2026-12-14', '18:15', 50),
      sess('5', '2026-12-15', '23:30', 20),
    ];
    const result = analyzeWeek(sessions, fixture.weekStart, fixture.weekEnd, ZONE);
    expect(result.insights).toHaveLength(2);
    expect(result.insights[1]).toEqual({ kind: 'MostActiveDay', dayOfWeek: 1, totalMinutes: 70 });

    const rhythm = computeUniversalRhythm('2026-12-15', [sess('late', '2026-12-15', '23:30', 20)], [], ZONE);
    expect(rhythm.peakWindowLabel).toBe('22 تا 24');
  });
});

describe('computeUniversalRhythm & computeRhythm', () => {
  it.each(fixture.heatThresholds)('maps score $score to heat level $expectedLevel', ({ score, expectedLevel }) => {
    const sessions = score > 0 ? [sess('s', '2026-12-14', '12:00', score)] : [];
    const report = computeUniversalRhythm('2026-12-14', sessions, [], ZONE);
    const cell = report.heatmapWeeks.flat().find((c) => c.localDate === '2026-12-14')!;
    expect(cell.level).toBe(expectedLevel);
  });

  it('forces future heatmap cells to level 0 and filters deleted-item completions in computeRhythm', () => {
    const today = '2026-12-14';
    const liveItem = createStudyItem({ id: 'live', title: 'Live', scheduledDate: today });
    const deadItem = createStudyItem({ id: 'dead', title: 'Dead', scheduledDate: today, deletedAt: 10 });
    const completions = [
      comp('live', today, true),
      comp('dead', today, true),
      comp('live', '2026-12-15', true),
    ];
    const report = computeRhythm(today, [], [liveItem, deadItem], completions, ZONE);
    expect(report.heatmapWeeks).toHaveLength(8);
    expect(report.heatmapWeeks.every((w) => w.length === 7)).toBe(true);
    const todayCell = report.heatmapWeeks.flat().find((c) => c.localDate === today)!;
    const futureCell = report.heatmapWeeks.flat().find((c) => c.localDate === '2026-12-15')!;
    expect(todayCell.completedTasks).toBe(1);
    expect(todayCell.level).toBe(1); // 1 * 25 = 25 < 45
    expect(futureCell.isFuture).toBe(true);
    expect(futureCell.level).toBe(0);
  });
});

describe('subjectProgress and mockResultsSummary', () => {
  it('maps missing subjects to neutral عمومی without inventing zero denominators', () => {
    const sub: Subject = {
      id: 'bio',
      name: 'زیست',
      colorTokenIndex: 2,
      iconKey: 'book',
      dailyTargetMinutes: null,
      weeklyTargetMinutes: null,
      isArchived: false,
      sortOrder: 0,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
    };
    const items = [
      createStudyItem({ id: 'a', title: 'A', subjectId: 'bio', scheduledDate: '2026-12-14', estimatedMinutes: 40, status: 'DONE' }),
      createStudyItem({ id: 'b', title: 'B', subjectId: 'orphan', scheduledDate: '2026-12-14', estimatedMinutes: 20 }),
    ];
    const rows = subjectProgress({ plan: null, items, completions: {}, overrides: [], today: '2026-12-14' }, [sub]);
    expect(rows.find((r) => r.subjectId === 'bio')).toMatchObject({ title: 'زیست', completedMinutes: 40, plannedMinutes: 40, completedCount: 1, totalCount: 1 });
    expect(rows.find((r) => r.subjectId === null)).toMatchObject({ title: 'عمومی', colorTokenIndex: 0, plannedMinutes: 20, completedCount: 0, totalCount: 1 });
  });

  it('summarizes mock results inside inclusive window and handles empty sets honestly', () => {
    const mock = (id: string, localDate: string, scorePercent: number, deletedAt: number | null = null): MockResult => ({
      id,
      title: id,
      localDate,
      scorePercent,
      rank: null,
      source: 'manual',
      updatedAt: 1,
      deletedAt,
    });
    expect(mockResultsSummary([], '2026-12-01', '2026-12-31')).toEqual({ count: 0, averagePercent: null, latest: null });

    const summary = mockResultsSummary(
      [
        mock('before', '2026-11-30', 10),
        mock('after', '2027-01-01', 10),
        mock('del', '2026-12-10', 100, 99),
        mock('b', '2026-12-31', 80),
        mock('a', '2026-12-01', 60),
      ],
      '2026-12-01',
      '2026-12-31',
    );
    expect(summary.count).toBe(2);
    expect(summary.averagePercent).toBe(70);
    expect(summary.latest?.id).toBe('b');
  });

  it('rejects blank title and out-of-range scorePercent at repository.saveMockResult boundary (W06)', async () => {
    const repo = await openRepository({ indexedDB: new IDBFactory(), now: () => 100 });
    try {
      await expect(repo.saveMockResult({
        id: 'm-blank', title: '   ', localDate: '2026-12-24', scorePercent: 50, rank: null, source: 'manual', updatedAt: 1, deletedAt: null,
      })).rejects.toThrow();
      await expect(repo.saveMockResult({
        id: 'm-over', title: 'آزمون', localDate: '2026-12-24', scorePercent: 101, rank: null, source: 'manual', updatedAt: 1, deletedAt: null,
      })).rejects.toThrow();
      await expect(repo.saveMockResult({
        id: 'm-nan', title: 'آزمون', localDate: '2026-12-24', scorePercent: Number.NaN, rank: null, source: 'manual', updatedAt: 1, deletedAt: null,
      })).rejects.toThrow();
      await repo.saveMockResult({
        id: 'm-ok', title: 'آزمون ۱', localDate: '2026-12-24', scorePercent: 72.5, rank: 120, source: 'manual', updatedAt: 1, deletedAt: null,
      });
      expect(repo.mocks()).toHaveLength(1);
      expect(repo.mocks()[0]?.scorePercent).toBe(72.5);
    } finally {
      await repo.dispose();
    }
  });
});
