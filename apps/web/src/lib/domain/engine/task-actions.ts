import type { Repository } from '../../data/repository';
import { addDays, gregorianParts } from '../date/gregorian';
import { completionKey, createStudyItem, newId as allocateId } from '../model';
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
    let completionPatch: Record<string, typeof itemCompletions[string]> | undefined;
    if (rows.length === 2) {
      const id = newId();
      if (Object.hasOwn(studyItems, id)) throw new Error('New task ID already exists');
      rows[1] = { ...rows[1]!, id };
      if (scope === 'THIS_ONLY') {
        const oldKey = completionKey(itemId, true, occurrenceDate);
        const old = itemCompletions[oldKey];
        if (old?.deletedAt === null) {
          completionPatch = {
            [oldKey]: { ...old, deletedAt: nowMs, updatedAt: nowMs },
            [completionKey(id, false, occurrenceDate)]: { ...old, itemId: id, occurrenceDate: 'ONCE', deletedAt: null, updatedAt: nowMs },
          };
        }
      }
    }
    const moveDate = kind === 'snooze' || (
      rows.length === 2 && kind === 'save' && patch && Object.hasOwn(patch, 'scheduledDate')
      && patch.scheduledDate !== item.scheduledDate && patch.scheduledDate !== occurrenceDate
    );
    if (moveDate) {
      const target = patch?.scheduledDate ?? null;
      if (target !== null) gregorianParts(target);
      const i = rows.length - 1;
      rows[i] = { ...rows[i]!, scheduledDate: target, originalDate: item.originalDate ?? (rows.length === 2 ? occurrenceDate : item.scheduledDate) };
    }
    affectedIds = rows.map(({ id }) => id);
    return {
      studyItems: Object.fromEntries(rows.map((row) => [row.id, row])),
      ...(completionPatch ? { itemCompletions: completionPatch } : {}),
    };
  });
  return { affectedIds, undo };
}

export const REVIEW_OFFSETS = [1, 3, 7, 14, 30] as const;

export async function toggleReviewFlag(
  repo: Repository,
  itemId: string,
  isReviewItem: boolean,
  nowMs: number,
): Promise<() => Promise<void>> {
  return repo.transaction(({ studyItems }) => {
    const item = Object.hasOwn(studyItems, itemId) ? studyItems[itemId] : undefined;
    if (!item || item.deletedAt !== null) throw new Error('Task no longer exists');
    return { studyItems: { [itemId]: { ...item, isReviewItem, updatedAt: nowMs } } };
  });
}

// One transaction flags the source and creates a single rev- one-off follow-up (W05).
export async function scheduleReviewFollowUp(
  repo: Repository,
  itemId: string,
  today: IsoDate,
  offsetDays: number,
  nowMs: number,
  makeId = () => allocateId('rev'),
): Promise<{ followUpId: string; undo: () => Promise<void> }> {
  gregorianParts(today);
  const followUpId = makeId();
  const undo = await repo.transaction(({ studyItems }) => {
    const source = Object.hasOwn(studyItems, itemId) ? studyItems[itemId] : undefined;
    if (!source || source.deletedAt !== null) throw new Error('Task no longer exists');
    if (Object.hasOwn(studyItems, followUpId)) throw new Error('Follow-up ID already exists');
    const title = source.title.startsWith('مرور: ') ? source.title : `مرور: ${source.title}`;
    const followUp = createStudyItem({
      id: followUpId,
      title,
      subjectId: source.subjectId,
      scheduledDate: addDays(today, offsetDays),
      scheduledTime: source.scheduledTime,
      estimatedMinutes: Math.min(30, Math.max(10, source.estimatedMinutes)),
      priority: 'P4',
      notes: source.notes,
      recurrence: null,
      createdAt: nowMs,
      updatedAt: nowMs,
    });
    return {
      studyItems: {
        [itemId]: { ...source, isReviewItem: true, updatedAt: nowMs },
        [followUpId]: followUp,
      },
    };
  });
  return { followUpId, undo };
}
