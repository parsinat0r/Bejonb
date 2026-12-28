import type { ErrorCard, IsoDate } from '../model';

export interface ReviewCount {
  due: number;
  total: number;
}

export function isDue(card: ErrorCard, today: IsoDate): boolean {
  return card.deletedAt == null && card.dueDate <= today;
}

export function dueCards(cards: readonly ErrorCard[], today: IsoDate): ErrorCard[] {
  return cards
    .filter((card) => isDue(card, today))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || b.updatedAt - a.updatedAt || a.id.localeCompare(b.id));
}

export function reviewCount(cards: readonly ErrorCard[], today: IsoDate): ReviewCount {
  let due = 0;
  let total = 0;
  for (const card of cards) {
    if (card.deletedAt != null) continue;
    total++;
    if (card.dueDate <= today) due++;
  }
  return { due, total };
}
