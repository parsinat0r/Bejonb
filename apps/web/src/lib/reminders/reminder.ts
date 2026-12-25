import type { CompletionMap, IsoDate, ItemCompletion, StudyItem } from '../domain/model';
import { visibleToday } from '../../routes/today/today-selectors';

export interface ReminderInput {
  enabled: boolean;
  today: IsoDate;
  dismissedDate: IsoDate | null;
  visible: boolean;
  items: readonly StudyItem[];
  completions: readonly ItemCompletion[];
}

export interface ReminderResult {
  due: boolean;
  count: number;
  items: StudyItem[];
}

export function reminderDue(input: ReminderInput): ReminderResult {
  if (!input.enabled || !input.visible || input.dismissedDate === input.today) {
    return { due: false, count: 0, items: [] };
  }
  const map: CompletionMap = Object.fromEntries(
    input.completions.map((c) => [`${c.itemId}|${c.occurrenceDate}`, c]),
  );
  const agenda = visibleToday(input.items, map, input.today);
  const items = agenda.pending.map((row) => row.item);
  return {
    due: items.length > 0,
    count: items.length,
    items,
  };
}

export function createReminderNotifier() {
  let notified = false;
  return {
    shouldNotify(eligible: boolean): boolean {
      if (!eligible) {
        notified = false;
        return false;
      }
      if (notified) return false;
      notified = true;
      return true;
    },
    reset() {
      notified = false;
    },
  };
}
