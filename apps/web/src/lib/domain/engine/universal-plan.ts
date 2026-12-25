import { addDays, daysBetween, isIsoDate, weekDates } from '../date/gregorian';
import { jalaliParts, jalaliToIso, monthLength } from '../date/jalali';
import type { IsoDate } from '../model';
import { activePlan, capForDate, compareSchedule, joinPlan, resolveOccurrence } from './plan-projection';
import type { PlannedOccurrence, PlanProjectionInput } from './plan-projection';
import { isRecurring, occursOn } from './recurrence';

export type PlanFrame = 'TODAY' | 'WEEK' | 'MONTH' | 'ALL';

export interface DaySnapshot {
  date: IsoDate;
  plannedMinutes: number;
  completedMinutes: number;
  capMinutes: number;
  items: PlannedOccurrence[];
}

export interface BurnupPoint {
  date: IsoDate;
  plannedMinutes: number;
  completedMinutes: number;
}

export interface SubjectStat {
  subjectId: string | null;
  plannedMinutes: number;
  completedMinutes: number;
  totalTasks: number;
  completedTasks: number;
}

function compareDay(a: PlannedOccurrence, b: PlannedOccurrence): number {
  return Number(a.state === 'DONE') - Number(b.state === 'DONE')
    || a.item.priority.localeCompare(b.item.priority) || compareSchedule(a.item, b.item);
}

function resolveDates(input: PlanProjectionInput, dates: readonly IsoDate[]): PlannedOccurrence[] {
  const tasks = joinPlan(input).sort((a, b) => compareSchedule(a.item, b.item));
  return dates.flatMap((date) => tasks
    .filter(({ effective }) => occursOn(effective, date))
    .map(({ item }) => resolveOccurrence(item, date, input.completions)));
}

export function overdueOccurrences(input: PlanProjectionInput, date: IsoDate): PlannedOccurrence[] {
  return joinPlan(input).flatMap(({ item, effective }) => {
    const scheduled = effective.scheduledDate;
    if (isRecurring(item) || !scheduled || scheduled >= date) return [];
    const row = resolveOccurrence(item, scheduled, input.completions);
    return row.state === 'DONE' ? [] : [row];
  }).sort((a, b) => a.occurrenceDate.localeCompare(b.occurrenceDate) || compareDay(a, b));
}

export function daySnapshot(input: PlanProjectionInput, date: IsoDate): DaySnapshot {
  const items = resolveDates(input, [date]).sort(compareDay);
  let plannedMinutes = 0;
  let completedMinutes = 0;
  for (const row of items) {
    plannedMinutes += row.item.estimatedMinutes;
    if (row.state === 'DONE') completedMinutes += row.item.estimatedMinutes;
  }
  return { date, plannedMinutes, completedMinutes, capMinutes: capForDate(input, date), items };
}

export function timeframeOccurrences(input: PlanProjectionInput, frame: PlanFrame, anchor: IsoDate): PlannedOccurrence[] {
  switch (frame) {
    case 'TODAY': return daySnapshot(input, anchor).items;
    case 'WEEK': return resolveDates(input, weekDates(anchor));
    case 'MONTH': {
      const { year, month } = jalaliParts(anchor);
      const start = jalaliToIso(year, month, 1);
      return resolveDates(input, Array.from({ length: monthLength(year, month) }, (_, index) => addDays(start, index)));
    }
    case 'ALL':
      return joinPlan(input).map(({ item, effective }) => {
        // ALL has one row per item, including inbox. Only a genuine occurrence can supply series completion.
        const date = isRecurring(item) && occursOn(effective, anchor) ? anchor : effective.scheduledDate ?? '';
        return {
          date: effective.scheduledDate,
          row: resolveOccurrence(item, date, input.completions, !isRecurring(item) || (date !== '' && occursOn(effective, date))),
        };
      }).sort((a, b) => Number(a.row.state === 'DONE') - Number(b.row.state === 'DONE')
        || Number(a.date === null) - Number(b.date === null)
        || (a.date ?? '').localeCompare(b.date ?? '')
        || compareDay(a.row, b.row)).map(({ row }) => row);
  }
}

export function universalBurnup(input: PlanProjectionInput): BurnupPoint[] {
  const { startDate, endDate } = activePlan(input) ?? {};
  const start = isIsoDate(startDate) ? startDate : addDays(input.today, -13);
  const end = isIsoDate(endDate) ? endDate : input.today;
  const days = Math.min(120, Math.max(0, daysBetween(start, end)));
  const dates = Array.from({ length: days + 1 }, (_, index) => addDays(start, index));
  const rows = resolveDates(input, dates);
  let index = 0;
  let plannedMinutes = 0;
  let completedMinutes = 0;
  return dates.map((date) => {
    while (rows[index]?.occurrenceDate === date) {
      const row = rows[index++]!;
      plannedMinutes += row.item.estimatedMinutes;
      if (row.state === 'DONE') completedMinutes += row.item.estimatedMinutes;
    }
    return { date, plannedMinutes, completedMinutes };
  });
}

export function subjectStats(input: PlanProjectionInput): SubjectStat[] {
  const stats = new Map<string | null, SubjectStat>();
  const completedSeries = new Map<string, IsoDate[]>();
  for (const [key, record] of Object.entries(input.completions)) {
    if (!record.done || record.deletedAt != null || !isIsoDate(record.occurrenceDate)
      || key !== `${record.itemId}|${record.occurrenceDate}`) continue;
    const dates = completedSeries.get(record.itemId) ?? [];
    dates.push(record.occurrenceDate);
    completedSeries.set(record.itemId, dates);
  }
  for (const { item, effective } of joinPlan(input)) {
    const { subjectId, estimatedMinutes } = item;
    const stat = stats.get(subjectId) ?? { subjectId, plannedMinutes: 0, completedMinutes: 0, totalTasks: 0, completedTasks: 0 };
    stat.totalTasks++;
    stat.plannedMinutes += estimatedMinutes;
    const done = isRecurring(item)
      ? completedSeries.get(item.id)?.some((date) => occursOn(effective, date))
      : resolveOccurrence(item, effective.scheduledDate ?? '', input.completions).state === 'DONE';
    if (done) {
      stat.completedTasks++;
      stat.completedMinutes += estimatedMinutes;
    }
    stats.set(subjectId, stat);
  }
  return [...stats.values()].sort((a, b) => Number(a.subjectId === null) - Number(b.subjectId === null)
    || (a.subjectId ?? '').localeCompare(b.subjectId ?? ''));
}
