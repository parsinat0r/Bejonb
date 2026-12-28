import { reviewCard } from '../domain/engine/sm2';
import type { ErrorCard, ReviewRating } from '../domain/model';

export function buildReviewedCard(
  existing: ErrorCard | undefined,
  rating: ReviewRating,
  today: string,
  updatedAt: number,
): ErrorCard | null {
  if (!existing || existing.deletedAt != null) return null;
  return reviewCard(existing, rating, today, updatedAt);
}
