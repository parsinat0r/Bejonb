import { describe, expect, it } from 'vitest';
import { createStudyItem } from '../../src/lib/domain/model';
import { inboxItems, logbookGroups, upcomingDays } from '../../src/lib/domain/engine/plan-sections';

describe('plan-sections (C09)', () => {
  it('projects upcoming 7 days starting at startDate, deduplicated and filtered by group', () => {
    const today = '2026-12-24';
    const bio = createStudyItem({ id: 'b1', title: 'زیست', scheduledDate: '2026-12-25', subjectId: 'bio', estimatedMinutes: 30 });
    const math = createStudyItem({ id: 'm1', title: 'ریاضی', scheduledDate: '2026-12-26', subjectId: 'math', estimatedMinutes: 45 });
    const undated = createStudyItem({ id: 'u1', title: 'بدون تاریخ', scheduledDate: null, subjectId: 'bio', estimatedMinutes: 20 });
    const deleted = createStudyItem({ id: 'd1', title: 'حذف‌شده', scheduledDate: '2026-12-25', deletedAt: 100 });
    const repeat = createStudyItem({
      id: 'r1', title: 'مرور روزانه', scheduledDate: '2026-12-24', estimatedMinutes: 15,
      recurrence: { type: 'DAILY', daysOfWeek: [], intervalDays: 1, intervalHours: null, dayOfMonth: null, endDate: '2026-12-26', skippedDates: ['2026-12-25'] },
    });

    const input = { plan: null, items: [bio, math, undated, deleted, repeat], completions: {}, overrides: [], today };
    const days = upcomingDays(input, '2026-12-25', 7);
    expect(days).toHaveLength(7);
    expect(days[0]!.date).toBe('2026-12-25');
    expect(days[0]!.rows.map((r) => r.item.id)).toEqual(['b1']);
    expect(days[1]!.rows.map((r) => r.item.id).sort()).toEqual(['m1', 'r1']);
    expect(days[2]!.rows).toEqual([]);

    const filtered = upcomingDays(input, '2026-12-25', 7, 'bio');
    expect(filtered.flatMap((d) => d.rows.map((r) => r.item.id))).toEqual(['b1']);

    expect(inboxItems(input).map((r) => r.item.id)).toEqual(['u1']);
    expect(inboxItems(input, 'math')).toEqual([]);
  });

  it('projects logbook with actual done occurrences descending and undated done once on initial page', () => {
    const today = '2026-12-24';
    const doneOnce = createStudyItem({ id: 'o1', title: 'انجام‌شده', scheduledDate: '2026-12-23', status: 'DONE' });
    const doneUndated = createStudyItem({ id: 'u2', title: 'صندوق تمام‌شده', scheduledDate: null, status: 'DONE' });
    const series = createStudyItem({
      id: 's1', title: 'تکرار', scheduledDate: '2026-12-20',
      recurrence: { type: 'DAILY', daysOfWeek: [], intervalDays: 1, intervalHours: null, dayOfMonth: null, endDate: null, skippedDates: [] },
    });
    const input = {
      plan: null,
      items: [doneOnce, doneUndated, series],
      completions: {
        'o1|ONCE': { itemId: 'o1', occurrenceDate: 'ONCE', done: true, actualMinutes: 20, completedAt: 1000, updatedAt: 1000, deletedAt: null },
        'u2|ONCE': { itemId: 'u2', occurrenceDate: 'ONCE', done: true, actualMinutes: 10, completedAt: 1000, updatedAt: 1000, deletedAt: null },
        's1|2026-12-22': { itemId: 's1', occurrenceDate: '2026-12-22', done: true, actualMinutes: 15, completedAt: 1000, updatedAt: 1000, deletedAt: null },
      },
      overrides: [],
      today,
    };

    const groups = logbookGroups(input, today, 30, null, true);
    expect(groups.map((g) => g.date)).toEqual(['2026-12-23', '2026-12-22', '']);
    expect(groups[0]!.rows.map((r) => r.item.id)).toEqual(['o1']);
    expect(groups[1]!.rows.map((r) => r.item.id)).toEqual(['s1']);
    expect(groups[2]!.rows.map((r) => r.item.id)).toEqual(['u2']);

    // Older page excludes undated done rows so they only appear once.
    const older = logbookGroups(input, '2026-11-23', 30, null, false);
    expect(older).toEqual([]);
  });
});
