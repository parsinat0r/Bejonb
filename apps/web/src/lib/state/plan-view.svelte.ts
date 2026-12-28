import { addDays, isIsoDate, todayIso, weekDates } from '../domain/date/gregorian';
import { jalaliParts, jalaliToIso, monthLength } from '../domain/date/jalali';
import type { PlannedOccurrence } from '../domain/engine/plan-projection';
import { daySnapshot, timeframeOccurrences, universalBurnup, type PlanFrame } from '../domain/engine/universal-plan';
import { planSections, type PlanSection } from '../domain/engine/plan-sections';
import type { IsoDate } from '../domain/model';
import { app } from './app.svelte';

export const planModes = ['LIST', 'CALENDAR', 'KANBAN', 'REVIEW'] as const;
export type PlanMode = (typeof planModes)[number];
export const planFrames = ['TODAY', 'WEEK', 'MONTH', 'ALL'] as const;
export interface PlanViewState {
  mode: PlanMode;
  frame: PlanFrame;
  subjectId: string | null;
  selectedDate: IsoDate;
  section?: PlanSection;
  upcomingStart?: IsoDate;
  logbookEnd?: IsoDate;
}

const storageKey = 'bejonb.plan.view';
const currentDate = () => todayIso();

function restore(): PlanViewState {
  const initial: PlanViewState = { mode: 'LIST', frame: 'TODAY', subjectId: null, selectedDate: currentDate(), section: 'day' };
  try {
    const saved: Partial<PlanViewState> | null = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    if (!saved) return initial;
    return {
      mode: saved.mode && planModes.includes(saved.mode) ? saved.mode : initial.mode,
      frame: saved.frame && planFrames.includes(saved.frame) ? saved.frame : initial.frame,
      subjectId: typeof saved.subjectId === 'string' ? saved.subjectId : null,
      selectedDate: isIsoDate(saved.selectedDate) ? saved.selectedDate : initial.selectedDate,
      section: saved.section && planSections.includes(saved.section) ? saved.section : 'day',
      upcomingStart: isIsoDate(saved.upcomingStart) ? saved.upcomingStart : undefined,
      logbookEnd: isIsoDate(saved.logbookEnd) ? saved.logbookEnd : undefined,
    };
  } catch {
    return initial;
  }
}

let view = $state.raw(restore());
let today = $state(currentDate());

function set(patch: Partial<PlanViewState>) {
  view = { ...view, ...patch };
  try { sessionStorage.setItem(storageKey, JSON.stringify(view)); } catch { /* Session storage is optional. */ }
}

export function shiftJalaliMonthClamped(iso: IsoDate, delta: number): IsoDate {
  const p = jalaliParts(iso);
  const idx = p.year * 12 + (p.month - 1) + delta;
  const year = Math.floor(idx / 12);
  const month = ((idx % 12) + 12) % 12 + 1;
  if (year < 1) return iso;
  return jalaliToIso(year, month, Math.min(p.day, monthLength(year, month)));
}

export const planView = {
  get mode() { return view.mode; },
  get frame() { return view.frame; },
  get subjectId() { return view.subjectId; },
  get selectedDate() { return view.selectedDate; },
  get today() { return today; },
  get section(): PlanSection { return view.section ?? 'day'; },
  get upcomingStart(): IsoDate { return view.upcomingStart ?? addDays(today, 1); },
  get logbookEnd(): IsoDate { return view.logbookEnd ?? today; },
  setMode(mode: PlanMode) { set({ mode }); },
  setFrame(frame: PlanFrame) { set({ frame }); },
  setSubject(subjectId: string | null) { set({ subjectId }); },
  setSection(section: PlanSection) { set({ mode: 'LIST', section }); },
  stepUpcoming(delta: number) {
    const min = addDays(today, 1);
    const next = addDays(view.upcomingStart ?? min, delta * 7);
    set({ upcomingStart: next < min ? min : next });
  },
  stepLogbook(delta: number) {
    const next = addDays(view.logbookEnd ?? today, delta * 30);
    set({ logbookEnd: next > today ? today : next });
  },
  setDate(selectedDate: IsoDate) { if (isIsoDate(selectedDate)) set({ selectedDate }); },
  stepRange(dir: -1 | 1) {
    if (view.mode === 'CALENDAR' || view.frame === 'MONTH') {
      set({ selectedDate: shiftJalaliMonthClamped(view.selectedDate, dir) });
    } else if (view.frame === 'WEEK') {
      set({ selectedDate: addDays(view.selectedDate, dir * 7) });
    } else if (view.frame === 'TODAY') {
      set({ selectedDate: addDays(view.selectedDate, dir) });
    }
  },
  refreshToday() {
    const date = currentDate();
    if (date === today) return;
    if (view.selectedDate === today) set({ selectedDate: date });
    today = date;
  },
};

export function createPlanQuery() {
  const plan = $derived(app.activePlan);
  const items = $derived(app.items);
  const completions = $derived(app.completions);
  const overrides = $derived(Object.values(app.dayOverrides));
  const subjects = $derived(app.subjects.filter((subject) => !subject.isArchived));
  const subjectId = $derived(subjects.some(({ id }) => id === view.subjectId) ? view.subjectId : null);
  const input = $derived({ plan, items, completions, overrides, today });
  const all = $derived(timeframeOccurrences(input, 'ALL', view.selectedDate));
  const monthBounds = $derived.by(() => {
    const { year, month } = jalaliParts(view.selectedDate);
    const first = jalaliToIso(year, month, 1);
    const count = monthLength(year, month);
    return { first, last: addDays(first, count - 1), count };
  });
  // R11: CALENDAR mode always derives the complete selected Jalali month independent of saved frame.
  const matching = $derived.by(() => {
    if (view.mode === 'CALENDAR') {
      return timeframeOccurrences(input, 'MONTH', view.selectedDate)
        .filter((row) => row.occurrenceDate >= monthBounds.first && row.occurrenceDate <= monthBounds.last);
    }
    return view.frame === 'ALL' ? all : timeframeOccurrences(input, view.frame, view.selectedDate);
  });
  const rows = $derived(subjectId ? matching.filter(({ item }) => item.subjectId === subjectId) : matching);
  const groups = $derived.by(() => {
    if (view.mode === 'KANBAN') return [];
    const byDate = new Map<IsoDate, PlannedOccurrence[]>();
    const dates = view.mode === 'CALENDAR'
      ? Array.from({ length: monthBounds.count }, (_, index) => addDays(monthBounds.first, index))
      : view.frame === 'WEEK' ? weekDates(view.selectedDate) : [view.selectedDate];
    for (const date of dates) byDate.set(date, []);
    for (const row of rows) {
      if (!row.occurrenceDate) continue;
      const group = byDate.get(row.occurrenceDate) ?? [];
      group.push(row);
      byDate.set(row.occurrenceDate, group);
    }
    return [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b))
      .map(([date, group]) => ({ date, rows: group, snapshot: daySnapshot(input, date) }));
  });
  const burnup = $derived.by(() => plan?.startDate && plan.startDate === plan.endDate
    ? [] : universalBurnup(input));

  return {
    get input() { return input; },
    get subjects() { return subjects; },
    get subjectId() { return subjectId; },
    get rows() { return rows; },
    get groups() { return groups; },
    get inbox() {
      const source = subjectId ? all.filter(({ item }) => item.subjectId === subjectId) : all;
      return source.filter(({ occurrenceDate }) => !occurrenceDate);
    },
    get hasItems() { return all.length > 0; },
    get hasFrameItems() { return matching.length > 0; },
    get burnup() { return burnup; },
  };
}

export type PlanDayGroup = ReturnType<typeof createPlanQuery>['groups'][number];
