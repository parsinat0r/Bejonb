import { gregorianParts, isIsoDate, todayIso } from '../domain/date/gregorian';
import { hijriParts } from '../domain/date/hijri';
import { jalaliParts } from '../domain/date/jalali';
import type { CalendarSystem } from '../domain/date/month-model';
import type { OccasionCategory } from '../domain/date/occasions';
import type { IsoDate } from '../domain/model';
import { openDatabase, readCalendarSystem, writeCalendarSystem } from '../data/db';
import { app } from './app.svelte';

export type CategoryFilter = ReadonlySet<OccasionCategory>;

export const calendarSystems: readonly CalendarSystem[] = ['jalali', 'gregorian', 'hijri'];

interface StoredCalendarView {
  system: CalendarSystem;
  year: number;
  month: number;
  selectedDate: IsoDate;
}

const storageKey = 'bejonb.calendar.view';
const currentDate = () => todayIso();

function partsFor(system: CalendarSystem, iso: IsoDate): { year: number; month: number } {
  if (system === 'gregorian') return gregorianParts(iso);
  if (system === 'hijri') return hijriParts(iso);
  return jalaliParts(iso);
}

function initialView(): StoredCalendarView {
  const date = currentDate();
  const { year, month } = partsFor('jalali', date);
  return {
    system: 'jalali',
    year,
    month,
    selectedDate: date,
  };
}

function restore(): StoredCalendarView {
  const fallback = initialView();
  try {
    const raw = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null') as Partial<StoredCalendarView> | null;
    if (!raw) return fallback;
    const system = raw.system && calendarSystems.includes(raw.system) ? raw.system : fallback.system;
    const selectedDate = isIsoDate(raw.selectedDate) ? raw.selectedDate : fallback.selectedDate;
    const validMonth = Number.isInteger(raw.year) && (raw.year ?? 0) >= 1 &&
      Number.isInteger(raw.month) && (raw.month ?? 0) >= 1 && (raw.month ?? 0) <= 12;
    const derived = partsFor(system, selectedDate);
    return {
      system,
      year: validMonth ? raw.year! : derived.year,
      month: validMonth ? raw.month! : derived.month,
      selectedDate,
    };
  } catch {
    return fallback;
  }
}

let state = $state.raw(restore());
let today = $state(currentDate());
let hydrated = false;

function save(next: StoredCalendarView) {
  state = next;
  try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Optional session state. */ }
}

function applySystem(system: CalendarSystem) {
  if (system === state.system) return;
  const { year, month } = partsFor(system, state.selectedDate);
  save({ ...state, system, year, month });
}

export const calendarView = {
  get system() { return state.system; },
  get year() { return state.year; },
  get month() { return state.month; },
  get selectedDate() { return state.selectedDate; },
  get today() { return today; },
  get categories(): CategoryFilter { return new Set(app.webPreferences.enabledOccasionCategories); },
  async hydrateSystem(): Promise<void> {
    if (hydrated || typeof indexedDB === 'undefined') return;
    hydrated = true;
    try {
      const db = await openDatabase(indexedDB);
      const saved = await readCalendarSystem(db);
      db.close();
      if (saved && calendarSystems.includes(saved as CalendarSystem)) {
        applySystem(saved as CalendarSystem);
      }
    } catch { /* Fallback to session or Jalali. */ }
  },
  async setSystem(system: CalendarSystem): Promise<boolean> {
    applySystem(system);
    if (typeof indexedDB === 'undefined') return false;
    try {
      const db = await openDatabase(indexedDB);
      await writeCalendarSystem(db, system);
      db.close();
      hydrated = true;
      return true;
    } catch {
      return false;
    }
  },
  shiftMonth(delta: number) {
    const total = state.year * 12 + (state.month - 1) + delta;
    const year = Math.floor(total / 12);
    const month = (total % 12 + 12) % 12 + 1;
    if (year < 1) return;
    save({ ...state, year, month });
  },
  goToday() {
    const date = currentDate();
    today = date;
    const { year, month } = partsFor(state.system, date);
    save({ ...state, selectedDate: date, year, month });
  },
  selectDate(selectedDate: IsoDate) {
    if (!isIsoDate(selectedDate)) return;
    save({ ...state, selectedDate });
  },
  refreshToday() {
    const date = currentDate();
    if (date === today) return;
    today = date;
  },
};
