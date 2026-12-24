import { gregorianParts, weekdayIso } from '../date/gregorian';
import { jalaliParts, monthLength } from '../date/jalali';
import { ONCE } from '../model';
import type { IsoDate, StudyItem } from '../model';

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

// Read-side rules from the pinned Android RecurrenceEngine. Scoped writes are added in Task 2.3.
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
      const days = (Date.parse(date) - Date.parse(anchor)) / 86_400_000;
      return days % Math.max(1, rule.intervalDays) === 0;
    }
  }
}
