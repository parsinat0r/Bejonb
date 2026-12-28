import { addDays, gregorianParts, todayIso } from '../../lib/domain/date/gregorian';
import { createStudyItem, newId } from '../../lib/domain/model';
import type { IsoDate, StudyItem } from '../../lib/domain/model';
import { app } from '../../lib/state/app.svelte';
import type { EditScope } from '../../lib/domain/engine/task-actions';
import { pushUndo, undoQueue, type UndoEntry } from '../../lib/state/undo.svelte';
import type { TodayOccurrence } from './today-selectors';

let taskActionsPromise: Promise<typeof import('../../lib/domain/engine/task-actions')> | undefined;
const loadTaskActions = () => (taskActionsPromise ??= import('../../lib/domain/engine/task-actions'));

type TaskFields = Pick<StudyItem, 'title' | 'subjectId' | 'scheduledDate' | 'scheduledTime' | 'estimatedMinutes' | 'priority' | 'recurrence'> & { notes?: string };

const DATE_KEY = 'bejonb.today.selectedDate';
const writeOptions = { rollbackOnFailure: true };

export function createTodayActions() {
  const initialDate = todayIso();
  let today = $state(initialDate);
  let selectedDate = $state(initialDate);
  let error = $state('');
  let busy = $state(false);

  function pick(date: IsoDate) {
    selectedDate = date;
    try { sessionStorage.setItem(DATE_KEY, date); } catch { /* Session storage is optional. */ }
  }

  function report(errorMessage = 'ذخیره نشد. دوباره تلاش کن.') {
    error = errorMessage;
  }

  return {
    get today() { return today; },
    get selectedDate() { return selectedDate; },
    get error() { return error; },
    get busy() { return busy || undoQueue.busy; },
    pick,
    restoreDate() {
      try {
        const saved = sessionStorage.getItem(DATE_KEY);
        if (saved) {
          gregorianParts(saved);
          selectedDate = saved;
        }
      } catch { /* An invalid or unavailable session entry leaves Today selected. */ }
    },
    refreshToday() {
      const current = todayIso();
      if (current === today) return;
      if (selectedDate === today) pick(current);
      today = current;
    },
    async save(fields: TaskFields, itemId: string | undefined, scope: EditScope, date: IsoDate) {
      const repo = app.repository;
      if (!repo || busy || undoQueue.busy) throw new Error('Task write unavailable');
      busy = true;
      error = '';
      try {
        if (itemId) {
          const { applyTaskCommand } = await loadTaskActions();
          const { undo } = await applyTaskCommand(repo, {
            kind: 'save', itemId, occurrenceDate: date, scope, patch: fields, nowMs: Date.now(),
          });
          pushUndo('ذخیره شد', undo);
        } else {
          const id = newId('item');
          await repo.saveItem(createStudyItem({ ...fields, id }), writeOptions);
          pushUndo('ذخیره شد', () => repo.deleteItem(id, writeOptions));
        }
      } finally {
        busy = false;
      }
    },
    async toggle(row: TodayOccurrence, date = row.occurrence === 'ONCE' ? selectedDate : row.occurrence) {
      const repo = app.repository;
      if (!repo || busy || undoQueue.busy) return;
      busy = true;
      error = '';
      try {
        const { applyTaskCommand } = await loadTaskActions();
        const { undo } = await applyTaskCommand(repo, {
          kind: 'complete', itemId: row.item.id, occurrenceDate: date,
          scope: 'THIS_ONLY', completed: !row.done, nowMs: Date.now(),
        });
        pushUndo(row.done ? 'وظیفه به انجام‌نشده برگشت' : 'وظیفه انجام شد', undo);
      } catch {
        report();
      } finally {
        busy = false;
      }
    },
    async change(kind: 'delete' | 'snooze', row: TodayOccurrence, date: IsoDate, scope: EditScope) {
      const repo = app.repository;
      if (!repo || busy || undoQueue.busy) throw new Error('Task write unavailable');
      busy = true;
      error = '';
      try {
        const { applyTaskCommand } = await loadTaskActions();
        const { undo } = await applyTaskCommand(repo, {
          kind, itemId: row.item.id, occurrenceDate: date, scope, nowMs: Date.now(),
          patch: kind === 'snooze' ? { scheduledDate: addDays(date, 1) } : undefined,
        });
        pushUndo(kind === 'delete' ? 'حذف شد' : 'وظیفه منتقل شد', undo);
      } finally {
        busy = false;
      }
    },
    async runUndo(entry: UndoEntry) {
      if (busy) return;
      error = '';
      try {
        await undoQueue.run(entry);
      } catch {
        report('بازگردانی انجام نشد. دوباره تلاش کن.');
      }
    },
  };
}
