import type { Repository } from '../../data/repository';
import { gregorianParts, isIsoDate } from '../date/gregorian';
import { completionKey, newId as allocateId, ONCE } from '../model';
import type { CompletionMap, IsoDate, ItemCompletion, StudyItem } from '../model';
import { proposeBacklog } from './backlog';
import { compareSchedule, joinPlan, type PlannedOccurrence, type PlanProjectionInput } from './plan-projection';
import { applyScopedEdit, isRecurring, occursOn } from './recurrence';
import type { EditScope } from './task-actions';
import { daySnapshot } from './universal-plan';

export interface TriageCandidate {
  itemId: string;
  occurrenceDate: IsoDate;
  reason: 'OVERDUE' | 'CAPACITY';
  suggestedDate: IsoDate | null;
}

type Unassigned = Omit<TriageCandidate, 'suggestedDate'> & { minutes: number };
const estimate = ({ item }: PlannedOccurrence) => Math.max(0, item.estimatedMinutes);
const priorityOrder = (a: PlannedOccurrence, b: PlannedOccurrence) =>
  a.item.priority.localeCompare(b.item.priority) || compareSchedule(a.item, b.item);

export function overdueCandidates(input: PlanProjectionInput, today: IsoDate): TriageCandidate[] {
  // The Android-backed backlog supplies overdue one-offs and the seven-day window.
  // daySnapshot supplies the same effective dates, completions and caps shown in Plan.
  const backlog = proposeBacklog(input, today);
  const days = backlog.moveDates.map((date) => daySnapshot(input, date));
  const first = days[0]!;
  const candidates: Unassigned[] = backlog.items.sort(priorityOrder).map((row) => ({
    itemId: row.item.id, occurrenceDate: row.occurrenceDate, reason: 'OVERDUE', minutes: estimate(row),
  }));

  let retained = first.items.reduce((minutes, row) => minutes + (row.state === 'DONE' ? estimate(row) : 0), 0);
  for (const row of first.items.filter(({ state }) => state !== 'DONE').sort(priorityOrder)) {
    const minutes = estimate(row);
    if (!minutes || retained + minutes <= first.capMinutes) retained += minutes;
    else candidates.push({ itemId: row.item.id, occurrenceDate: today, reason: 'CAPACITY', minutes });
  }

  const room = days.map((day) => day.capMinutes - day.plannedMinutes);
  const seen = new Set<string>();
  const result: TriageCandidate[] = [];
  for (const { minutes, ...candidate } of candidates) {
    if (seen.has(candidate.itemId)) continue;
    seen.add(candidate.itemId);
    const index = room.findIndex((available, day) => (day > 0 || candidate.reason === 'OVERDUE')
      && (!minutes || available >= minutes));
    if (index >= 0) room[index]! -= minutes;
    result.push({ ...candidate, suggestedDate: days[index]?.date ?? null });
  }
  return result;
}

export interface BatchMove {
  itemId: string;
  fromDate: IsoDate;
  toDate: IsoDate;
  scope: EditScope;
}

export const batchScopes = ['THIS_ONLY', 'THIS_AND_FUTURE', 'ALL'] as const;

export function availableMoveScopes(
  item: StudyItem, from: IsoDate, to: IsoDate, completions: CompletionMap,
): readonly EditScope[] {
  if (!isRecurring(item)) return ['ALL'];
  const hasHistory = (start: IsoDate) => Object.values(completions).some((entry) =>
    entry.itemId === item.id && entry.deletedAt == null && isIsoDate(entry.occurrenceDate)
      && entry.occurrenceDate >= start);
  const canReanchor = occursOn({ ...item, scheduledDate: to }, to);
  return batchScopes.filter((scope) => scope === 'THIS_ONLY' || (canReanchor && (
    scope === 'ALL'
      ? !hasHistory('')
      : !hasHistory(from) && (from === item.scheduledDate || to > from)
  )));
}

export async function applyBatchMove(
  repo: Repository, moves: readonly BatchMove[], newId = () => allocateId('item'),
): Promise<{ undo: () => Promise<void> }> {
  if (!moves.length) throw new Error('Empty batch');
  const undo = await repo.transaction(({ studyItems, itemCompletions, studyPlans, dayOverrides }) => {
    const now = Date.now();
    const snapshot: PlanProjectionInput = {
      plan: Object.values(studyPlans).find((plan) => plan.isActive && plan.deletedAt == null) ?? null,
      items: Object.values(studyItems), completions: itemCompletions,
      overrides: Object.values(dayOverrides), today: moves[0]!.toDate,
    };
    const pool = new Map(joinPlan(snapshot).map((row) => [row.item.id, row]));
    const items = new Map<string, StudyItem>();
    const completions = new Map<string, ItemCompletion>();

    for (const { itemId, fromDate, toDate, scope } of moves) {
      gregorianParts(toDate);
      if (fromDate !== '') gregorianParts(fromDate);
      const entry = pool.get(itemId);
      if (!entry || items.has(itemId) || fromDate === toDate) throw new Error('Stale or conflicting batch move');
      const { item, effective } = entry;
      if (!(fromDate === '' ? effective.scheduledDate === null && !isRecurring(item) : occursOn(effective, fromDate))
        || !availableMoveScopes(effective, fromDate, toDate, itemCompletions).includes(scope)) {
        throw new Error('Occurrence or scope has changed');
      }

      const rows = applyScopedEdit(effective, item, fromDate, scope, itemId, now);
      const split = rows.length === 2;
      const id = split ? newId() : itemId;
      if (split && (!id || Object.hasOwn(studyItems, id) || items.has(id))) throw new Error('Batch item ID already exists');
      const moved = {
        ...rows.at(-1)!, id, scheduledDate: toDate,
        originalDate: item.originalDate ?? (split ? fromDate : item.scheduledDate),
        legacyTaskId: split ? null : item.legacyTaskId,
      };
      if (joinPlan({ ...snapshot, items: [moved] })[0]?.effective.scheduledDate !== toDate) {
        throw new Error('Destination conflicts with a day override');
      }
      if (split) items.set(itemId, { ...rows[0]!, scheduledDate: item.scheduledDate });
      items.set(id, moved);

      if (split && scope === 'THIS_ONLY') {
        const key = completionKey(itemId, true, fromDate);
        const done = Object.hasOwn(itemCompletions, key) ? itemCompletions[key] : undefined;
        if (done && done.deletedAt == null && done.itemId === itemId && done.occurrenceDate === fromDate) {
          const nextKey = completionKey(id, false, toDate);
          if (Object.hasOwn(itemCompletions, nextKey)) throw new Error('Batch completion ID already exists');
          completions.set(key, { ...done, deletedAt: now, updatedAt: now });
          completions.set(nextKey, { ...done, itemId: id, occurrenceDate: ONCE, updatedAt: now });
        }
      }
    }
    return { studyItems: Object.fromEntries(items), itemCompletions: Object.fromEntries(completions) };
  });
  return { undo };
}
