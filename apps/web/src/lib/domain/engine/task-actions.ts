import type { Repository } from '../../data/repository';
import { gregorianParts } from '../date/gregorian';
import { completionKey, newId as allocateId } from '../model';
import type { IsoDate, StudyItem } from '../model';
import { applyScopedDelete, applyScopedEdit, isRecurring, occurrenceKey } from './recurrence';

export type EditScope = 'THIS_ONLY' | 'THIS_AND_FUTURE' | 'ALL';

export interface TaskCommand {
  kind: 'save' | 'delete' | 'complete' | 'snooze';
  itemId: string;
  occurrenceDate: IsoDate;
  scope: EditScope;
  patch?: Partial<StudyItem>;
  completed?: boolean;
  nowMs: number;
}

export async function applyTaskCommand(
  repo: Repository,
  command: TaskCommand,
  newId = () => allocateId('item'),
): Promise<{ affectedIds: string[]; undo: () => Promise<void> }> {
  const { itemId, occurrenceDate, scope, nowMs, kind, patch } = command;
  gregorianParts(occurrenceDate);
  let affectedIds: string[] = [];
  const undo = await repo.transaction(({ studyItems, itemCompletions }) => {
    const item = Object.hasOwn(studyItems, itemId) ? studyItems[itemId] : undefined;
    if (!item || item.deletedAt !== null) throw new Error('Task no longer exists');

    affectedIds = [itemId];
    if (kind === 'complete') {
      const recurring = isRecurring(item);
      const key = completionKey(itemId, recurring, occurrenceDate);
      const previous = itemCompletions[key];
      const done = command.completed ?? true;
      return {
        itemCompletions: { [key]: {
          itemId, occurrenceDate: occurrenceKey(item, occurrenceDate), done, deletedAt: null,
          updatedAt: nowMs, actualMinutes: previous?.actualMinutes ?? null,
          completedAt: done ? previous?.completedAt ?? nowMs : null,
        } },
        ...(recurring ? {} : { studyItems: { [itemId]: {
          ...item, status: done ? 'DONE' as const : 'TODO' as const, updatedAt: nowMs,
        } } }),
      };
    }
    if (kind === 'delete') return { studyItems: { [itemId]: applyScopedDelete(item, occurrenceDate, scope, nowMs) } };

    const edited = { ...item, ...patch, id: itemId, createdAt: item.createdAt };
    const rows = applyScopedEdit(item, edited, occurrenceDate, scope, itemId, nowMs);
    if (rows.length === 2) {
      const id = newId();
      if (Object.hasOwn(studyItems, id)) throw new Error('New task ID already exists');
      rows[1] = { ...rows[1]!, id };
    }
    if (kind === 'snooze') {
      const target = patch?.scheduledDate ?? null;
      if (target !== null) gregorianParts(target);
      const moved = rows[rows.length - 1]!;
      rows[rows.length - 1] = {
        ...moved, scheduledDate: target,
        originalDate: item.originalDate ?? (rows.length === 2 ? occurrenceDate : item.scheduledDate),
      };
    }
    affectedIds = rows.map(({ id }) => id);
    return { studyItems: Object.fromEntries(rows.map((row) => [row.id, row])) };
  });
  return { affectedIds, undo };
}
