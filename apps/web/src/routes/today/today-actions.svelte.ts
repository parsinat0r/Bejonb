import { gregorianParts, todayIso } from '../../lib/domain/date/gregorian';
import { createStudyItem, newId } from '../../lib/domain/model';
import type { IsoDate, StudyItem } from '../../lib/domain/model';
import { app } from '../../lib/state/app.svelte';
import type { UndoAction } from '../../lib/ui/UndoSnackbar.svelte';
import type { TodayOccurrence } from './today-selectors';

type TaskFields = Pick<StudyItem, 'title' | 'scheduledDate' | 'scheduledTime' | 'estimatedMinutes' | 'priority' | 'recurrence'>;

const DATE_KEY = 'bejonb.today.selectedDate';
const writeOptions = { rollbackOnFailure: true };

export function createTodayActions() {
  const initialDate = todayIso();
  let today = $state(initialDate);
  let selectedDate = $state(initialDate);
  let undo = $state.raw<UndoAction | null>(null);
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
    get undo() { return undo; },
    get error() { return error; },
    get busy() { return busy; },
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
    async save(fields: TaskFields, itemId?: string) {
      const repo = app.repository;
      if (!repo || busy) throw new Error('Task write unavailable');
      const existing = itemId ? repo.items().find(({ id }) => id === itemId) : undefined;
      if (itemId && !existing) throw new Error('Task no longer exists');
      const id = itemId ?? newId('item');
      busy = true;
      error = '';
      try {
        const item = existing ? { ...existing, ...fields } : createStudyItem({ ...fields, id });
        await repo.saveItem(item, writeOptions);
        undo = {
          label: 'ذخیره شد',
          run: existing ? () => repo.saveItem(existing, writeOptions) : () => repo.deleteItem(id, writeOptions),
        };
      } finally {
        busy = false;
      }
    },
    async toggle(row: TodayOccurrence) {
      const repo = app.repository;
      if (!repo || busy) return;
      busy = true;
      error = '';
      try {
        await repo.toggleCompletion(row.item.id, row.occurrence, !row.done, 0, writeOptions);
        if (!row.done) {
          undo = {
            label: 'وظیفه انجام شد',
            run: () => repo.restoreCompletion(row.item.id, row.occurrence, row.item.status, row.completion),
          };
        } else {
          undo = null;
        }
      } catch {
        report();
      } finally {
        busy = false;
      }
    },
    async runUndo(action: UndoAction) {
      if (busy || action !== undo) return;
      busy = true;
      error = '';
      try {
        await action.run();
        undo = null;
      } catch {
        report('بازگردانی انجام نشد. دوباره تلاش کن.');
      } finally {
        busy = false;
      }
    },
    dismissUndo(action: UndoAction) {
      if (action === undo) undo = null;
    },
  };
}
