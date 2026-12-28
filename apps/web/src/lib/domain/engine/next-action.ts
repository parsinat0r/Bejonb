import { isIsoDate, todayIso } from '../date/gregorian';
import type { IsoDate, StudyItem } from '../model';
import { activeItem, compareSchedule, joinPlan, resolveOccurrence } from './plan-projection';
import type { PlannedOccurrence, PlanProjectionInput } from './plan-projection';
import { isRecurring, occursOn } from './recurrence';
import { daySnapshot, overdueOccurrences } from './universal-plan';

function scheduledSeconds(time: string | null): number | null {
  const match = time?.trim().match(/^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(\.\d{1,9})?)?$/);
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] ?? 0) + Number(match[4] ?? 0) : null;
}

function rankAll(
  rows: readonly PlannedOccurrence[], items: readonly StudyItem[], completions: PlanProjectionInput['completions'],
  today: IsoDate, now: Date,
): PlannedOccurrence[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  const seconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;

  function dependencyDone(id: string): boolean {
    const dependency = byId.get(id);
    if (!dependency || !activeItem(dependency)) return false;
    if (!isRecurring(dependency)) {
      return resolveOccurrence(dependency, dependency.scheduledDate ?? '', completions).state === 'DONE';
    }
    return Object.entries(completions).some(([key, record]) => {
      if (record.itemId !== id || !record.done || record.deletedAt != null || key !== `${id}|${record.occurrenceDate}`) return false;
      return isIsoDate(record.occurrenceDate) && record.occurrenceDate <= today
        && occursOn(dependency, record.occurrenceDate);
    });
  }

  return rows.flatMap((row) => {
    if (row.state === 'DONE' || !row.item.deps.every(dependencyDone)) return [];
    const overdue = row.occurrenceDate < today;
    const time = scheduledSeconds(row.item.scheduledTime);
    if (!overdue && time !== null && time > seconds) return [];
    return [{ row, tier: overdue ? 0 : row.state === 'IN_PROGRESS' ? 1 : 2, untimed: time === null }];
  }).sort((a, b) => a.tier - b.tier || Number(a.untimed) - Number(b.untimed)
    || a.row.item.priority.localeCompare(b.row.item.priority) || compareSchedule(a.row.item, b.row.item))
    .map(({ row }) => row);
}

export function selectNextAction(input: PlanProjectionInput, nowMs: number): PlannedOccurrence | null {
  const now = new Date(nowMs);
  if (!Number.isFinite(now.getTime())) return null;
  const effective = new Map(joinPlan(input).map(({ item, effective }) => [item.id, effective]));
  const items = input.items.map((item) => effective.get(item.id) ?? item);
  const rows = [...overdueOccurrences(input, input.today), ...daySnapshot(input, input.today).items];
  return rankAll(rows, items, input.completions, input.today, now)[0] ?? null;
}

export function rankTodayActions(
  items: readonly StudyItem[], completions: PlanProjectionInput['completions'], selected: IsoDate, now: Date, allItems = items,
): PlannedOccurrence[] {
  if (selected !== todayIso(now)) return [];
  const rows = items.filter((item) => occursOn(item, selected)).map((item) => resolveOccurrence(item, selected, completions));
  return rankAll(rows, allItems, completions, selected, now);
}

// Today supplies an already filtered agenda, including any items bound to the current plan.
export function selectTodayAction(
  items: readonly StudyItem[], completions: PlanProjectionInput['completions'], selected: IsoDate, now: Date, allItems = items,
): PlannedOccurrence | null {
  return rankTodayActions(items, completions, selected, now, allItems)[0] ?? null;
}
