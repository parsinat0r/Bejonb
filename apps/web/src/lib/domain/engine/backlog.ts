import { addDays, daysBetween } from '../date/gregorian';
import type { IsoDate } from '../model';
import type { PlannedOccurrence, PlanProjectionInput } from './plan-projection';
import { overdueOccurrences } from './universal-plan';

interface BacklogPreset {
  capacityMinutes: number;
  assignments: Record<string, IsoDate>;
}

export interface BacklogPlan {
  items: PlannedOccurrence[];
  choices: readonly ('MOVE' | 'MARK_DONE' | 'KEEP')[];
  moveDates: IsoDate[];
  presets: BacklogPreset[];
}

const windowDays = 7;

function distribute(items: readonly PlannedOccurrence[], dates: readonly IsoDate[], todayCap: number): Record<string, IsoDate> {
  const ranked = [...items].sort((a, b) => a.item.priority.localeCompare(b.item.priority)
    || a.item.sortOrder - b.item.sortOrder || (a.item.id < b.item.id ? -1 : a.item.id > b.item.id ? 1 : 0));
  const loads = dates.map(() => 0);
  return Object.fromEntries(ranked.map(({ item }) => {
    const minutes = Math.max(0, item.estimatedMinutes);
    if (!minutes) return [item.id, dates[0]!];
    let offset = loads.findIndex((load, index) => load + minutes <= (index === 0 ? Math.max(0, todayCap) : 180));
    if (offset < 0) {
      offset = 1;
      for (let i = 2; i < loads.length; i++) if (loads[i]! < loads[offset]!) offset = i;
      if (loads.length === 1) offset = 0;
    }
    loads[offset]! += minutes;
    return [item.id, dates[offset]!];
  }));
}

export function proposeBacklog(input: PlanProjectionInput, today: IsoDate): BacklogPlan {
  const items = overdueOccurrences(input, today);
  const length = Math.min(windowDays, daysBetween(today, '9999-12-31') + 1);
  const moveDates = Array.from({ length }, (_, index) => addDays(today, index));
  return {
    items, choices: ['MOVE', 'MARK_DONE', 'KEEP'], moveDates,
    presets: items.length > 1 ? [60, 120, 240].map((capacityMinutes) => ({
      capacityMinutes, assignments: distribute(items, moveDates, capacityMinutes),
    })) : [],
  };
}
