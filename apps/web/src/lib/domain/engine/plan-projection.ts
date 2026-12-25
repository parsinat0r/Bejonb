import { isIsoDate } from '../date/gregorian';
import type { DayOverride, GoalEvent, IsoDate, ItemCompletion, StudyItem, StudyItemStatus, StudyPlan } from '../model';
import { isRecurring, occurrenceKey } from './recurrence';

export interface PlanProjectionInput {
  plan: StudyPlan | null;
  items: readonly StudyItem[];
  completions: Readonly<Record<string, ItemCompletion>>;
  overrides: readonly DayOverride[];
  goals?: readonly GoalEvent[];
  today: IsoDate;
}

export interface PlannedOccurrence {
  item: StudyItem;
  occurrenceDate: IsoDate;
  occurrenceKey: string;
  state: StudyItemStatus;
  actualMinutes: number;
}

const compareText = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

export function compareSchedule(a: StudyItem, b: StudyItem): number {
  return a.sortOrder - b.sortOrder || a.createdAt - b.createdAt || compareText(a.id, b.id);
}

export function activeItem(item: StudyItem): boolean {
  return item.deletedAt == null && !item.isArchived;
}

export function activePlan(input: PlanProjectionInput): StudyPlan | null {
  return input.plan && input.plan.deletedAt == null && input.plan.isActive ? input.plan : null;
}

function overridesByDay(input: PlanProjectionInput): Map<IsoDate, DayOverride> {
  const byDay = new Map<IsoDate, DayOverride>();
  for (const override of input.overrides) {
    if (override.deletedAt != null) continue;
    const previous = byDay.get(override.localDate);
    if (!previous || override.updatedAt > previous.updatedAt) byDay.set(override.localDate, override);
  }
  return byDay;
}

function effectiveDate(item: StudyItem, byDay: ReadonlyMap<IsoDate, DayOverride>): IsoDate | null {
  let date = item.scheduledDate;
  if (!isIsoDate(date)) return null;
  if (item.legacyTaskId == null) return date;
  const seen = new Set([date]);
  for (;;) {
    const next: string | undefined = byDay.get(date)?.movedTasks[item.legacyTaskId];
    if (!next || !isIsoDate(next)) return date;
    if (seen.has(next)) return next;
    seen.add(next);
    date = next;
  }
}

// Join the snapshot once: unbound tasks and tasks for the active plan share the same item-ID namespace.
export function joinPlan(input: PlanProjectionInput): { item: StudyItem; effective: StudyItem }[] {
  const plan = activePlan(input);
  const byDay = overridesByDay(input);
  const unique = new Map<string, StudyItem>();
  for (const item of input.items) {
    if (!activeItem(item) || (item.planId !== null && item.planId !== plan?.id)) continue;
    const previous = unique.get(item.id);
    if (!previous || item.updatedAt > previous.updatedAt) unique.set(item.id, item);
  }
  return [...unique.values()].map((item) => {
    const date = effectiveDate(item, byDay);
    return { item, effective: date === item.scheduledDate ? item : { ...item, scheduledDate: date } };
  });
}

export function effectiveAgendaItems(input: PlanProjectionInput): StudyItem[] {
  return joinPlan(input).map(({ effective }) => effective);
}

export function capForDate(input: PlanProjectionInput, date: IsoDate): number {
  return Math.max(0, overridesByDay(input).get(date)?.customCapMinutes ?? activePlan(input)?.dailyCapMinutes ?? 240);
}

export function resolveOccurrence(
  item: StudyItem, date: IsoDate, completions: PlanProjectionInput['completions'], eligible = true,
): PlannedOccurrence {
  const key = occurrenceKey(item, date);
  const found = eligible ? completions[`${item.id}|${key}`] : undefined;
  const completion = found?.deletedAt == null && found?.itemId === item.id && found.occurrenceDate === key ? found : undefined;
  const done = completion?.done ?? (!isRecurring(item) && item.status === 'DONE');
  return {
    item, occurrenceDate: date, occurrenceKey: key,
    state: done ? 'DONE' : item.status === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'TODO',
    actualMinutes: completion?.actualMinutes ?? 0,
  };
}
