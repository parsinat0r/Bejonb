import type { IsoDate, RecurrenceRule, TaskPriority } from './model';
import { parseTask } from './text/nlp';

export type DraftField = 'date' | 'time' | 'duration' | 'priority' | 'recurrence';

export interface TaskDraft {
  text: string;
  title: string;
  scheduledDate: IsoDate | null;
  scheduledTime: string | null;
  estimatedMinutes: number;
  priority: TaskPriority;
  recurrence: RecurrenceRule | null;
  overridden: ReadonlySet<DraftField>;
  suggested: ReadonlySet<DraftField>;
  saveError: string | null;
}

export type DraftOverride =
  | { field: 'date'; value: IsoDate | null }
  | { field: 'time'; value: string | null }
  | { field: 'duration'; value: number }
  | { field: 'priority'; value: TaskPriority }
  | { field: 'recurrence'; value: RecurrenceRule | null };

export function draftFromText(text: string, today: IsoDate, selectedDate: IsoDate): TaskDraft {
  const parsed = parseTask(text, today);
  const suggested = new Set<DraftField>();
  if (parsed.scheduledDate !== null) suggested.add('date');
  if (parsed.scheduledTime !== null) suggested.add('time');
  if (parsed.estimatedMinutes !== null) suggested.add('duration');
  if (parsed.priority !== null) suggested.add('priority');
  if (parsed.recurrence !== null) suggested.add('recurrence');

  return {
    text,
    title: parsed.cleanTitle,
    scheduledDate: parsed.scheduledDate ?? selectedDate,
    scheduledTime: parsed.scheduledTime,
    estimatedMinutes: parsed.estimatedMinutes ?? 25,
    priority: parsed.priority ?? 'P4',
    recurrence: parsed.recurrence,
    suggested,
    overridden: new Set(),
    saveError: null,
  };
}

export function syncDraft(draft: TaskDraft, text: string, today: IsoDate, selectedDate: IsoDate): TaskDraft {
  const next = draftFromText(text, today, selectedDate);
  const { overridden } = draft;
  return {
    ...next,
    scheduledDate: overridden.has('date') ? draft.scheduledDate : next.scheduledDate,
    scheduledTime: overridden.has('time') ? draft.scheduledTime : next.scheduledTime,
    estimatedMinutes: overridden.has('duration') ? draft.estimatedMinutes : next.estimatedMinutes,
    priority: overridden.has('priority') ? draft.priority : next.priority,
    recurrence: overridden.has('recurrence') ? draft.recurrence : next.recurrence,
    overridden,
  };
}

export function overrideField(draft: TaskDraft, change: DraftOverride): TaskDraft {
  const next = { ...draft, overridden: new Set([...draft.overridden, change.field]), saveError: null };
  switch (change.field) {
    case 'date': return { ...next, scheduledDate: change.value };
    case 'time': return { ...next, scheduledTime: change.value };
    case 'duration': return { ...next, estimatedMinutes: change.value };
    case 'priority': return { ...next, priority: change.value };
    case 'recurrence': return { ...next, recurrence: change.value };
  }
}
