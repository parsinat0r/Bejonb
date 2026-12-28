import { addDays } from '../date/gregorian';
import type { IsoDate } from '../model';
import type { PlannedOccurrence } from './plan-projection';
import { daySnapshot, timeframeOccurrences, type DaySnapshot } from './universal-plan';

export const planSections = ['day', 'upcoming', 'inbox', 'logbook'] as const;
export type PlanSection = (typeof planSections)[number];

type PlanInput = Parameters<typeof daySnapshot>[0];

export interface SectionDayGroup {
  date: IsoDate;
  rows: PlannedOccurrence[];
  snapshot: DaySnapshot;
}

export interface LogbookGroup {
  date: IsoDate | '';
  rows: PlannedOccurrence[];
}

export function upcomingDays(
  input: PlanInput,
  startDate: IsoDate,
  count = 7,
  subjectId: string | null = null,
): SectionDayGroup[] {
  const result: SectionDayGroup[] = [];
  for (let i = 0; i < count; i++) {
    const date = addDays(startDate, i);
    const snapshot = daySnapshot(input, date);
    const seen = new Set<string>();
    const rows: PlannedOccurrence[] = [];
    for (const row of timeframeOccurrences(input, 'TODAY', date)) {
      if (subjectId && row.item.subjectId !== subjectId) continue;
      const key = `${row.item.id}|${row.occurrenceKey}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(row);
    }
    result.push({ date, rows, snapshot });
  }
  return result;
}

export function inboxItems(
  input: PlanInput,
  subjectId: string | null = null,
): PlannedOccurrence[] {
  const all = timeframeOccurrences(input, 'ALL', input.today);
  return all.filter((row) => !row.occurrenceDate && (!subjectId || row.item.subjectId === subjectId));
}

export function logbookGroups(
  input: PlanInput,
  endDate: IsoDate,
  days = 30,
  subjectId: string | null = null,
  includeUndated = true,
): LogbookGroup[] {
  const groups: LogbookGroup[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < days; i++) {
    const date = addDays(endDate, -i);
    const rows: PlannedOccurrence[] = [];
    for (const row of timeframeOccurrences(input, 'TODAY', date)) {
      if (row.state !== 'DONE') continue;
      if (subjectId && row.item.subjectId !== subjectId) continue;
      const key = `${row.item.id}|${row.occurrenceKey}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(row);
    }
    if (rows.length > 0) groups.push({ date, rows });
  }
  if (includeUndated) {
    const undated = inboxItems(input, subjectId).filter((row) => row.state === 'DONE');
    if (undated.length > 0) groups.push({ date: '', rows: undated });
  }
  return groups;
}
