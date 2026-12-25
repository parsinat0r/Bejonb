import { addDays, todayIso } from '../domain/date/gregorian';
import type { IsoDate } from '../domain/model';

const currentDate = () => todayIso(undefined, 'Asia/Tehran');

let weekEnd = $state<IsoDate>(currentDate());
let subjectId = $state<string | null>(null);

export const analyticsView = {
  get today() { return currentDate(); },
  get weekEnd() { return weekEnd; },
  get weekStart() { return addDays(weekEnd, -6); },
  get subjectId() { return subjectId; },
  shiftWeek(deltaWeeks: number) {
    weekEnd = addDays(weekEnd, deltaWeeks * 7);
  },
  setSubject(next: string | null) {
    subjectId = next;
  },
  resetWeek() {
    weekEnd = currentDate();
  },
};
