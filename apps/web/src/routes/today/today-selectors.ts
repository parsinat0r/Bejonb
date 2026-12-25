import { rankTodayActions, selectTodayAction } from '../../lib/domain/engine/next-action';
import { todayIso } from '../../lib/domain/date/gregorian';
import { occurrenceKey, occursOn } from '../../lib/domain/engine/recurrence';
import type { CompletionMap, IsoDate, ItemCompletion, StudyItem } from '../../lib/domain/model';

export interface TodayOccurrence {
  item: StudyItem;
  occurrence: string;
  key: string;
  completion: ItemCompletion | null;
  done: boolean;
  actualMinutes: number | null;
}

function compareItems(a: StudyItem, b: StudyItem): number {
  return (a.scheduledTime ?? '99:99').localeCompare(b.scheduledTime ?? '99:99')
    || a.priority.localeCompare(b.priority)
    || a.sortOrder - b.sortOrder
    || a.createdAt - b.createdAt
    || a.id.localeCompare(b.id);
}

export function visibleToday(
  items: readonly StudyItem[], completions: CompletionMap, date: IsoDate,
): { pending: TodayOccurrence[]; completed: TodayOccurrence[] } {
  const pending: TodayOccurrence[] = [];
  const completed: TodayOccurrence[] = [];
  for (const item of items.filter((item) => occursOn(item, date)).sort(compareItems)) {
    const occurrence = occurrenceKey(item, date);
    const key = `${item.id}|${occurrence}`;
    const entry = completions[key];
    const completion = entry?.deletedAt == null ? entry ?? null : null;
    const done = completion?.done ?? (occurrence === 'ONCE' && item.status === 'DONE');
    const row = { item, occurrence, key, completion, done, actualMinutes: completion?.actualMinutes ?? null };
    (done ? completed : pending).push(row);
  }
  return { pending, completed };
}

export function todayNextItem(
  items: StudyItem[], now: Date, date = todayIso(now), completions: CompletionMap = {}, allItems = items,
): StudyItem | null {
  return selectTodayAction(items, completions, date, now, allItems)?.item ?? null;
}

export function todayRankedItems(
  items: StudyItem[], now: Date, date = todayIso(now), completions: CompletionMap = {}, allItems = items,
): StudyItem[] {
  return rankTodayActions(items, completions, date, now, allItems).map(({ item }) => item);
}
