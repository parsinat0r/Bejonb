import { describe, expect, it } from 'vitest';
import type { ErrorCard, ReviewRating } from '../../src/lib/domain/model';
import { reviewCard } from '../../src/lib/domain/engine/sm2';
import { dueCards, isDue, reviewCount } from '../../src/lib/domain/engine/review-selectors';
import fixture from '../fixtures/android/sm2-cases.json';

function makeCard(overrides: Partial<ErrorCard> = {}): ErrorCard {
  return {
    id: 'err-1',
    subject: 'Neurology',
    question: 'Stroke thrombolysis window',
    note: '4.5 hours',
    attachmentName: 'img.webp',
    easeFactor: 2.5,
    intervalDays: 0,
    reps: 0,
    dueDate: '2026-12-08',
    updatedAt: 1000,
    deletedAt: null,
    subjectId: 'sub-neuro',
    ...overrides,
  };
}

describe('SM-2 scheduler (Task 6.1)', () => {
  it.each(fixture.cases)('matches pinned Android case: $name', (c) => {
    const input = makeCard(c.start);
    const snapshot = structuredClone(input);
    const next = reviewCard(input, c.rating as ReviewRating, c.today, 5000);

    expect(next.easeFactor).toBeCloseTo(c.expected.easeFactor, 10);
    expect(next.intervalDays).toBe(c.expected.intervalDays);
    expect(next.reps).toBe(c.expected.reps);
    expect(next.dueDate).toBe(c.expected.dueDate);
    expect(next.updatedAt).toBe(5000);
    // Preserves identity and metadata without mutating input.
    expect(next.id).toBe(input.id);
    expect(next.subject).toBe(input.subject);
    expect(next.question).toBe(input.question);
    expect(next.note).toBe(input.note);
    expect(next.attachmentName).toBe(input.attachmentName);
    expect(next.subjectId).toBe(input.subjectId);
    expect(input).toEqual(snapshot);
  });

  it('anchors overdue reviews on the review day rather than the old due date (W04)', () => {
    const card = makeCard({ dueDate: '2026-12-01', reps: 0, intervalDays: 0 });
    expect(reviewCard(card, 'GOOD', '2026-12-24', 1).dueDate).toBe('2026-12-25');

    const again = reviewCard(makeCard({ dueDate: '2026-12-01', reps: 3, intervalDays: 10 }), 'AGAIN', '2026-12-24', 2);
    expect(again.dueDate).toBe('2026-12-25');
    expect(again.reps).toBe(0);

    const secondGood = reviewCard(makeCard({ dueDate: '2026-12-01', reps: 1, intervalDays: 1 }), 'GOOD', '2026-12-24', 3);
    expect(secondGood.dueDate).toBe('2026-12-30');
  });

  it('rejects an unknown rating at runtime as well as the type boundary', () => {
    expect(() => reviewCard(makeCard(), 'UNKNOWN' as ReviewRating, '2026-12-24', 1)).toThrow(RangeError);
  });

  it('maintains monotonic interval thresholds across ratings', () => {
    const base = makeCard({ reps: 2, intervalDays: 6, easeFactor: 2.5 });
    const again = reviewCard(base, 'AGAIN', '2026-12-24', 1).intervalDays;
    const hard = reviewCard(base, 'HARD', '2026-12-24', 1).intervalDays;
    const good = reviewCard(base, 'GOOD', '2026-12-24', 1).intervalDays;
    const easy = reviewCard(base, 'EASY', '2026-12-24', 1).intervalDays;
    expect(again).toBeLessThan(hard);
    expect(hard).toBeLessThan(good);
    expect(good).toBeLessThan(easy);
  });
});

describe('review selectors', () => {
  it('filters live due cards, sorts stably by due date, and excludes deleted cards from counts', () => {
    const cards = [
      makeCard({ id: 'later', dueDate: '2026-12-25', updatedAt: 10 }),
      makeCard({ id: 'today-old', dueDate: '2026-12-24', updatedAt: 10 }),
      makeCard({ id: 'today-new', dueDate: '2026-12-24', updatedAt: 20 }),
      makeCard({ id: 'past', dueDate: '2026-12-20', updatedAt: 5 }),
      makeCard({ id: 'deleted', dueDate: '2026-12-20', deletedAt: 100 }),
    ];

    expect(isDue(cards[3]!, '2026-12-24')).toBe(true);
    expect(isDue(cards[1]!, '2026-12-24')).toBe(true);
    expect(isDue(cards[0]!, '2026-12-24')).toBe(false);
    expect(isDue(cards[4]!, '2026-12-24')).toBe(false);

    expect(dueCards(cards, '2026-12-24').map((c) => c.id)).toEqual(['past', 'today-new', 'today-old']);
    expect(reviewCount(cards, '2026-12-24')).toEqual({ due: 3, total: 4 });
  });
});
