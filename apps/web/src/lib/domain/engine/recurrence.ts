import { addDays, daysBetween, gregorianParts, weekdayIso } from '../date/gregorian';
import { jalaliParts, monthLength } from '../date/jalali';
import { ONCE } from '../model';
import type { IsoDate, RecurrenceRule, StudyItem } from '../model';

type RecurrenceEditScope = 'THIS_ONLY' | 'THIS_AND_FUTURE' | 'ALL';

export function isRecurring(item: StudyItem): boolean {
  return item.recurrence !== null && item.recurrence.type !== 'NONE';
}

export function occurrenceKey(item: StudyItem, date: IsoDate): string {
  return isRecurring(item) ? date : ONCE;
}

function validDate(value: IsoDate): boolean {
  try {
    gregorianParts(value);
    return true;
  } catch {
    return false;
  }
}

// Eligibility follows the pinned Android RecurrenceEngine.
export function occursOn(item: StudyItem, date: IsoDate): boolean {
  if (item.deletedAt != null || item.isArchived) return false;
  const { scheduledDate: anchor, recurrence: rule } = item;
  if (!rule || rule.type === 'NONE') return anchor === date;
  if (!anchor || date < anchor || !validDate(anchor)) return false;
  if (rule.endDate && date > rule.endDate && validDate(rule.endDate)) return false;
  if (rule.skippedDates.includes(date)) return false;

  switch (rule.type) {
    case 'DAILY': return true;
    case 'WEEKDAYS': return weekdayIso(date) !== 4 && weekdayIso(date) !== 5;
    case 'SPECIFIC_DAYS': return rule.daysOfWeek.includes(weekdayIso(date));
    case 'WEEKLY': return weekdayIso(date) === weekdayIso(anchor);
    case 'MONTHLY': {
      const current = jalaliParts(date);
      const day = rule.dayOfMonth ?? jalaliParts(anchor).day;
      return current.day === Math.min(Math.max(1, day), monthLength(current.year, current.month));
    }
    case 'INTERVAL_DAYS': {
      const days = daysBetween(anchor, date);
      return days % Math.max(1, rule.intervalDays) === 0;
    }
  }
}

export function occurrenceDates(item: StudyItem, from: IsoDate, to: IsoDate): IsoDate[] {
  const anchor = item.scheduledDate;
  if (!anchor || !validDate(anchor) || item.deletedAt != null || item.isArchived || from > to) return [];
  if (!isRecurring(item)) return anchor >= from && anchor <= to ? [anchor] : [];

  const start = anchor > from ? anchor : from;
  const endDate = item.recurrence?.endDate;
  const end = endDate && endDate < to && validDate(endDate) ? endDate : to;
  const dates: IsoDate[] = [];
  for (let date = start; date <= end; date = addDays(date, 1)) {
    if (occursOn(item, date)) dates.push(date);
    if (date === end) break;
  }
  return dates;
}

export function skipOccurrence(item: StudyItem, date: IsoDate): StudyItem {
  const rule = item.recurrence;
  if (!rule || rule.type === 'NONE') return item;
  return { ...item, recurrence: { ...rule, skippedDates: [...new Set([...rule.skippedDates, date])] } };
}

export function unskipOccurrence(item: StudyItem, date: IsoDate): StudyItem {
  const rule = item.recurrence;
  if (!rule?.skippedDates.includes(date)) return item;
  return { ...item, recurrence: { ...rule, skippedDates: rule.skippedDates.filter((day) => day !== date) } };
}

function isAfterAnchor(item: StudyItem, date: IsoDate): boolean {
  const anchor = item.scheduledDate;
  return anchor !== null && validDate(anchor) && date > anchor;
}

function endBefore(item: StudyItem, rule: RecurrenceRule, cutoff: IsoDate, nowMs: number): StudyItem {
  return { ...item, recurrence: { ...rule, endDate: addDays(cutoff, -1) }, updatedAt: nowMs };
}

export function applyScopedDelete(
  item: StudyItem,
  occurrenceDate: IsoDate,
  scope: RecurrenceEditScope,
  nowMs: number,
): StudyItem {
  const rule = item.recurrence;
  if (rule && rule.type !== 'NONE') {
    if (scope === 'THIS_ONLY') return { ...skipOccurrence(item, occurrenceDate), updatedAt: nowMs };
    if (scope === 'THIS_AND_FUTURE' && isAfterAnchor(item, occurrenceDate)) {
      return endBefore(item, rule, occurrenceDate, nowMs);
    }
  }
  return { ...item, deletedAt: nowMs, updatedAt: nowMs };
}

// As on Android, the edited record carries the original ID for in-place saves.
export function applyScopedEdit(
  original: StudyItem,
  edited: StudyItem,
  occurrenceDate: IsoDate,
  scope: RecurrenceEditScope,
  newItemId: string,
  nowMs: number,
): StudyItem[] {
  const rule = original.recurrence;
  const replacement = { ...edited, updatedAt: nowMs };
  if (!rule || rule.type === 'NONE' || scope === 'ALL') return [replacement];

  const newItem = { ...replacement, id: newItemId, scheduledDate: occurrenceDate, createdAt: nowMs };
  if (scope === 'THIS_ONLY') {
    return [
      { ...skipOccurrence(original, occurrenceDate), updatedAt: nowMs },
      { ...newItem, recurrence: null },
    ];
  }
  if (isAfterAnchor(original, occurrenceDate)) return [endBefore(original, rule, occurrenceDate, nowMs), newItem];
  return [replacement];
}
