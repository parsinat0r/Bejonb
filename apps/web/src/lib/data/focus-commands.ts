import { recordedMinutes, sessionIdFor, type FocusRecord } from '../domain/engine/focus-timer';
import type { StudySession, UniversalBackupSnapshot } from '../domain/model';

export interface FocusCommitResult {
  logged: boolean;
  nextSnapshot: UniversalBackupSnapshot;
  nextFocus: FocusRecord | null;
}

export function buildFocusCommit(
  prevSnapshot: UniversalBackupSnapshot,
  settled: FocusRecord,
  options: { nextFocus: FocusRecord | null; logWork: boolean; subject?: string },
  updatedAt: number,
): FocusCommitResult {
  let logged = false;
  let nextSnapshot = prevSnapshot;

  if (options.logWork && settled.phase === 'WORK') {
    const logId = sessionIdFor(settled);
    if (!Object.hasOwn(prevSnapshot.studySessions, logId)) {
      logged = true;
      const minutes = recordedMinutes(settled);
      const session: StudySession = {
        id: logId,
        taskId: null,
        subject: options.subject ?? 'عمومی',
        localDate: settled.localDate,
        durationMinutes: minutes,
        startedAt: settled.startedAt,
        endedAt: settled.finishedAt ?? updatedAt,
        updatedAt,
        deletedAt: null,
        itemId: settled.itemId,
      };
      let itemCompletions = prevSnapshot.itemCompletions;
      if (settled.itemId !== null && settled.occurrenceKey !== null) {
        const compKey = `${settled.itemId}|${settled.occurrenceKey}`;
        const previousComp = Object.hasOwn(itemCompletions, compKey) ? itemCompletions[compKey] : undefined;
        const nextMinutes = (previousComp?.actualMinutes ?? 0) + minutes;
        itemCompletions = {
          ...itemCompletions,
          [compKey]: {
            itemId: settled.itemId,
            occurrenceDate: settled.occurrenceKey,
            done: previousComp?.done ?? false,
            actualMinutes: nextMinutes,
            completedAt: previousComp?.completedAt ?? null,
            updatedAt,
            deletedAt: null,
          },
        };
      }
      nextSnapshot = {
        ...prevSnapshot,
        studySessions: { ...prevSnapshot.studySessions, [logId]: session },
        itemCompletions,
      };
    }
  }

  return {
    logged,
    nextSnapshot,
    nextFocus: options.nextFocus === null ? null : structuredClone(options.nextFocus),
  };
}
