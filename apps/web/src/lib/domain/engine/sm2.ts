import { addDays } from '../date/gregorian';
import type { ErrorCard, IsoDate, ReviewRating } from '../model';

const RATING_QUALITY: Readonly<Record<ReviewRating, number>> = {
  AGAIN: 1,
  HARD: 3,
  GOOD: 4,
  EASY: 5,
};

// Literal port of Sm2Scheduler.kt at 2b6c62a. Always anchors dueDate on today (W04).
export function reviewCard(
  card: ErrorCard,
  rating: ReviewRating,
  today: IsoDate,
  nowMs: number,
): ErrorCard {
  const q = Object.hasOwn(RATING_QUALITY, rating) ? RATING_QUALITY[rating] : undefined;
  if (q === undefined) {
    throw new RangeError(`Unknown review rating: ${String(rating)}`);
  }

  const newEase = Math.max(
    1.3,
    card.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
  );

  let newReps: number;
  let newInterval: number;
  if (q < 3) {
    newReps = 0;
    newInterval = 1;
  } else {
    newReps = card.reps + 1;
    if (newReps === 1) newInterval = 1;
    else if (newReps === 2) newInterval = 6;
    else newInterval = Math.max(1, Math.round(card.intervalDays * newEase));
  }

  return {
    ...card,
    easeFactor: newEase,
    intervalDays: newInterval,
    reps: newReps,
    dueDate: addDays(today, newInterval),
    updatedAt: nowMs,
  };
}
