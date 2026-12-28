import { describe, expect, it, vi } from 'vitest';
import { createStudyItem, type ItemCompletion, type StudySession, type Subject } from '../../src/lib/domain/model';
import {
  buildStoryData,
  STUDY_STORY_STYLES,
  type StudyStoryStyle,
} from '../../src/lib/story/story-data';
import { resolveStoryPalette } from '../../src/lib/story/card-palette';
import { renderStory, storyPng, wrapStoryText } from '../../src/lib/story/story-render';

function makeSession(overrides: Partial<StudySession> & Pick<StudySession, 'id' | 'localDate' | 'durationMinutes'>): StudySession {
  return {
    taskId: null,
    subject: 'عمومی',
    startedAt: 1,
    endedAt: 2,
    updatedAt: 1,
    deletedAt: null,
    itemId: null,
    ...overrides,
  };
}

function makeCompletion(itemId: string, occurrenceDate: string, actualMinutes: number, done = true, deletedAt: number | null = null): ItemCompletion {
  return { itemId, occurrenceDate, done, actualMinutes, completedAt: 1, updatedAt: 1, deletedAt };
}

describe('buildStoryData (Task 7.3 + W07)', () => {
  it('labels positive tie or focus win as تمرکز ثبت‌شده, and completed-only win as زمان وظایف انجام‌شده', () => {
    const items = [
      createStudyItem({ id: 't1', title: 'زیست', scheduledDate: '2026-12-24', estimatedMinutes: 30, status: 'DONE' }),
    ];
    const completions: ItemCompletion[] = [makeCompletion('t1', 'ONCE', 30)];

    const focusWin = buildStoryData({
      date: '2026-12-24',
      today: '2026-12-24',
      items,
      completions,
      sessions: [makeSession({ id: 's1', localDate: '2026-12-24', durationMinutes: 95 })],
      subjects: [],
    });
    expect(focusWin.completedMinutes).toBe(30);
    expect(focusWin.focusMinutesToday).toBe(95);
    expect(focusWin.displayedStudyMinutes).toBe(95);
    expect(focusWin.measureLabel).toBe('تمرکز ثبت‌شده');
    expect(focusWin.accessibleDescription).toContain('تمرکز ثبت‌شده');

    const completedWin = buildStoryData({
      date: '2026-12-24',
      today: '2026-12-24',
      items,
      completions,
      sessions: [],
      subjects: [],
    });
    expect(completedWin.completedMinutes).toBe(30);
    expect(completedWin.focusMinutesToday).toBe(0);
    expect(completedWin.displayedStudyMinutes).toBe(30);
    expect(completedWin.measureLabel).toBe('زمان وظایف انجام‌شده');
    expect(completedWin.accessibleDescription).toContain('زمان وظایف انجام‌شده');

    const positiveTie = buildStoryData({
      date: '2026-12-24',
      today: '2026-12-24',
      items,
      completions,
      sessions: [makeSession({ id: 's2', localDate: '2026-12-24', durationMinutes: 30 })],
      subjects: [],
    });
    expect(positiveTie.measureLabel).toBe('تمرکز ثبت‌شده');
  });

  it('separates focus measure, day ring (33%), overall progress (25%), and 7-day active window', () => {
    const subjects: Subject[] = [
      { id: 's1', name: 'زیست', colorTokenIndex: 1, iconKey: '', dailyTargetMinutes: null, weeklyTargetMinutes: null, sortOrder: 0, isArchived: false, createdAt: 1, updatedAt: 1, deletedAt: null },
      { id: 's2', name: 'شیمی', colorTokenIndex: 2, iconKey: '', dailyTargetMinutes: null, weeklyTargetMinutes: null, sortOrder: 1, isArchived: false, createdAt: 1, updatedAt: 1, deletedAt: null },
    ];
    const items = [
      createStudyItem({ id: 't1', title: 'فصل ۱', subjectId: 's1', scheduledDate: '2026-12-24', estimatedMinutes: 30, status: 'DONE' }),
      createStudyItem({ id: 't2', title: 'فصل ۲', subjectId: 's1', scheduledDate: '2026-12-24', estimatedMinutes: 60, status: 'TODO' }),
      createStudyItem({ id: 't3', title: 'تست ۱', subjectId: 's2', scheduledDate: '2026-12-25', estimatedMinutes: 20, status: 'TODO' }),
      createStudyItem({ id: 't4', title: 'تست ۲', subjectId: 's2', scheduledDate: '2026-12-26', estimatedMinutes: 20, status: 'TODO' }),
    ];
    const completions: ItemCompletion[] = [
      { ...makeCompletion('t1', 'ONCE', 30), completedAt: Date.UTC(2026, 11, 24, 9) },
    ];
    const sessions: StudySession[] = [
      makeSession({ id: 's1', localDate: '2026-12-24', durationMinutes: 95 }),
      makeSession({ id: 's-old', localDate: '2026-12-10', durationMinutes: 30 }),
      makeSession({ id: 's-in', localDate: '2026-12-18', durationMinutes: 20 }),
    ];

    const data = buildStoryData({
      date: '2026-12-24',
      today: '2026-12-24',
      items,
      completions,
      sessions,
      subjects,
      timeZone: 'Asia/Tehran',
    });

    expect(data.measureLabel).toBe('تمرکز ثبت‌شده');
    expect(data.displayedStudyMinutes).toBe(95);
    expect(data.completedMinutes).toBe(30);
    expect(data.plannedMinutes).toBe(90);
    expect(data.dayProgressPercent).toBe(33);
    expect(data.overallCompletedTasks).toBe(1);
    expect(data.overallTotalTasks).toBe(4);
    expect(data.overallProgressPercent).toBe(25);
    expect(data.activeDaysCount).toBe(2);
    expect(data.accessibleDescription).toContain('۳۳٪');
    expect(data.accessibleDescription).toContain('۲۵٪');
    expect(data.accessibleDescription).toContain('زیست');
  });

  it('excludes deleted or zero-duration sessions and leaves dayProgressPercent null for zero plan', () => {
    const data = buildStoryData({
      date: '2026-12-24',
      today: '2026-12-24',
      items: [],
      completions: [],
      sessions: [
        makeSession({ id: 'del', localDate: '2026-12-24', durationMinutes: 50, deletedAt: 10 }),
        makeSession({ id: 'zero', localDate: '2026-12-24', durationMinutes: 0 }),
      ],
      subjects: [],
    });
    expect(data.focusMinutesToday).toBe(0);
    expect(data.plannedMinutes).toBe(0);
    expect(data.dayProgressPercent).toBeNull();
    expect(data.overallProgressPercent).toBeNull();
    expect(data.dayNumber).toBeNull();
    expect(data.phaseTitle).toBe('بدون برنامه');
    expect(data.topSubjects).toEqual([]);
  });

  it('groups topSubjects by estimatedMinutes, defaults to عمومی, keeps stable ties, and caps at 3', () => {
    const subjects: Subject[] = [
      { id: 's1', name: 'ریاضی', colorTokenIndex: 1, iconKey: '', dailyTargetMinutes: null, weeklyTargetMinutes: null, sortOrder: 0, isArchived: false, createdAt: 1, updatedAt: 1, deletedAt: null },
      { id: 's2', name: 'فیزیک', colorTokenIndex: 2, iconKey: '', dailyTargetMinutes: null, weeklyTargetMinutes: null, sortOrder: 1, isArchived: false, createdAt: 1, updatedAt: 1, deletedAt: null },
      { id: 's3', name: 'شیمی', colorTokenIndex: 3, iconKey: '', dailyTargetMinutes: null, weeklyTargetMinutes: null, sortOrder: 2, isArchived: false, createdAt: 1, updatedAt: 1, deletedAt: null },
    ];
    const items = [
      createStudyItem({ id: 'i1', title: 'تمرین ۱', subjectId: 's1', scheduledDate: '2026-12-24', estimatedMinutes: 40, status: 'DONE' }),
      createStudyItem({ id: 'i2', title: 'تمرین ۲', subjectId: 's2', scheduledDate: '2026-12-24', estimatedMinutes: 40, status: 'DONE' }),
      createStudyItem({ id: 'i3', title: 'تمرین ۳', subjectId: 's3', scheduledDate: '2026-12-24', estimatedMinutes: 20, status: 'DONE' }),
      createStudyItem({ id: 'i4', title: 'آزاد', subjectId: null, scheduledDate: '2026-12-24', estimatedMinutes: 10, status: 'DONE' }),
      createStudyItem({ id: 'i5', title: 'صفر', subjectId: 's3', scheduledDate: '2026-12-24', estimatedMinutes: 0, status: 'DONE' }),
      createStudyItem({ id: 'i6', title: 'باقی‌مانده', subjectId: 's3', scheduledDate: '2026-12-24', estimatedMinutes: 90, status: 'TODO' }),
    ];
    const completions: ItemCompletion[] = [
      makeCompletion('i1', 'ONCE', 5),
      makeCompletion('i2', 'ONCE', 5),
      makeCompletion('i3', 'ONCE', 5),
      makeCompletion('i4', 'ONCE', 5),
      makeCompletion('i5', 'ONCE', 0),
    ];
    const data = buildStoryData({
      date: '2026-12-24',
      today: '2026-12-24',
      items,
      completions,
      sessions: [],
      subjects,
    });
    expect(data.completedTasks).toBe(5);
    expect(data.totalTasks).toBe(6);
    expect(data.topSubjects).toEqual([
      ['ریاضی', 40],
      ['فیزیک', 40],
      ['شیمی', 20],
    ]);
    expect(data.overallProgressPercent).toBeGreaterThan(0);
    expect(data.overallProgressPercent).toBeLessThanOrEqual(100);
  });

  it('counts distinct active completion dates through today only', () => {
    const completions: ItemCompletion[] = [
      { ...makeCompletion('a', '2026-12-20', 20), completedAt: Date.UTC(2026, 11, 20, 10) },
      { ...makeCompletion('b', '2026-12-20', 10), completedAt: Date.UTC(2026, 11, 20, 15) },
      { ...makeCompletion('c', '2026-12-24', 15), completedAt: Date.UTC(2026, 11, 24, 10) },
      { ...makeCompletion('d', '2026-12-28', 15), completedAt: Date.UTC(2026, 11, 28, 10) },
      makeCompletion('e', '2026-12-22', 15, true, 99),
    ];
    const data = buildStoryData({
      date: '2026-12-24',
      today: '2026-12-24',
      items: [],
      completions,
      sessions: [],
      subjects: [],
      timeZone: 'Asia/Tehran',
    });
    expect(data.activeDaysCount).toBe(2);
  });
});

function fakeContext() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 0,
    lineCap: 'round',
    font: '',
    textAlign: 'right',
    textBaseline: 'alphabetic',
    direction: 'rtl',
    createLinearGradient: () => ({ addColorStop: vi.fn() }),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    roundRect: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
    measureText: (text: string) => ({ width: text.length * 16 }),
  } as unknown as CanvasRenderingContext2D;
}

describe('story rendering (Task 7.3)', () => {
  it('wraps long text without clipping into empty lines', () => {
    const ctx = fakeContext();
    const lines = wrapStoryText(ctx, 'این یک عنوان بسیار طولانی برای بررسی شکست خط در کارت امروز است', 220, 3);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.length).toBeLessThanOrEqual(3);
  });

  it('draws 1080x1440 canvas for all three styles and rejects null toBlob', async () => {
    const ctx = fakeContext();
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ctx,
      toBlob: (cb: BlobCallback) => cb(new Blob(['png'], { type: 'image/png' })),
    } as unknown as HTMLCanvasElement;

    const data = buildStoryData({
      date: '2026-12-24',
      today: '2026-12-24',
      items: [],
      completions: [],
      sessions: [],
      subjects: [],
    });

    for (const style of STUDY_STORY_STYLES.map((s) => s.id as StudyStoryStyle)) {
      await renderStory(canvas, data, style, { skipFontLoad: true, skipLogoLoad: true });
      expect(canvas.width).toBe(1080);
      expect(canvas.height).toBe(1440);
    }

    const blob = await storyPng(data, 'SOFT_PASTEL', { skipFontLoad: true, skipLogoLoad: true, canvasFactory: () => canvas });
    expect(blob.type).toBe('image/png');

    const nullCanvas = {
      ...canvas,
      toBlob: (cb: BlobCallback) => cb(null),
    } as unknown as HTMLCanvasElement;
    await expect(storyPng(data, 'SOFT_PASTEL', { skipFontLoad: true, skipLogoLoad: true, canvasFactory: () => nullCanvas })).rejects.toThrow();
  });

  it('keeps SOFT_PASTEL light and QUIET_NIGHT dark regardless of ambient UI scheme', () => {
    expect(resolveStoryPalette('SOFT_PASTEL', 'bejonb', 'light')).toEqual(
      resolveStoryPalette('SOFT_PASTEL', 'bejonb', 'dark'),
    );
    expect(resolveStoryPalette('QUIET_NIGHT', 'bejonb', 'light')).toEqual(
      resolveStoryPalette('QUIET_NIGHT', 'bejonb', 'dark'),
    );
    expect(resolveStoryPalette('EDITORIAL_TINT', 'bejonb', 'light').bgTop).not.toBe(
      resolveStoryPalette('EDITORIAL_TINT', 'bejonb', 'dark').bgTop,
    );
  });
});
