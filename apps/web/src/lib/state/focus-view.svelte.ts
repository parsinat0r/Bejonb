import { todayIso } from '../domain/date/gregorian';
import {
  addMinutes,
  advancePhase,
  cancelFocus,
  finishFocus,
  pause as pauseRecord,
  remainingMs,
  resume as resumeRecord,
  settleFocus,
  skipBreak,
  startFocus,
  type FocusConfig,
  type FocusRecord,
} from '../domain/engine/focus-timer';
import { occurrenceKey } from '../domain/engine/recurrence';
import type { IsoDate, StudyItem } from '../domain/model';
import { recoverFocus } from '../services/focus-store';
import { app } from './app.svelte';
import { closeOverlay, nav, openOverlay } from './navigation.svelte';

export interface FocusTarget {
  item: StudyItem | null;
  occurrenceDate: IsoDate | null;
  occurrenceKey: string | null;
}

let record = $state.raw<FocusRecord | null>(null);
let launcherOpen = $state(false);
let target = $state.raw<FocusTarget>({ item: null, occurrenceDate: null, occurrenceKey: null });
let minimized = $state(false);
let busy = $state(false);
let error = $state('');
let notice = $state('');
let nowMs = $state(Date.now());
let returnFocus = $state<HTMLElement | null>(null);
let needsAck = $state(false);
let ticker: ReturnType<typeof setInterval> | undefined;

function subjectName(itemId: string | null): string {
  if (!itemId) return 'عمومی';
  const item = app.items.find((entry) => entry.id === itemId);
  if (!item?.subjectId) return 'عمومی';
  return app.subjects.find((s) => s.id === item.subjectId)?.name ?? 'عمومی';
}

function syncTicker() {
  clearInterval(ticker);
  ticker = undefined;
  if (!record || record.finishedAt !== null || record.anchor.kind !== 'running') return;
  ticker = setInterval(() => {
    void tick(Date.now());
  }, 1000);
}

async function persist(next: FocusRecord | null) {
  const repo = app.repository;
  if (!repo) throw new Error('Repository unavailable');
  await repo.setActiveFocus(next);
  record = next;
  syncTicker();
}

async function tick(at: number) {
  nowMs = at;
  const current = record;
  if (!current || current.finishedAt !== null || current.anchor.kind !== 'running' || busy) return;
  const { record: settled, completedNow } = settleFocus(current, at);
  if (!completedNow) return;
  busy = true;
  error = '';
  try {
    const repo = app.repository;
    if (!repo) throw new Error('Repository unavailable');
    if (settled.config.mode === 'POMODORO' && !document.hidden) {
      const next = advancePhase(settled, at, todayIso(new Date(at), 'Asia/Tehran'));
      await repo.commitFocus(settled, {
        nextFocus: next,
        logWork: settled.phase === 'WORK',
        subject: subjectName(settled.itemId),
      });
      record = next;
      syncTicker();
    } else {
      await repo.commitFocus(settled, {
        nextFocus: settled,
        logWork: settled.phase === 'WORK',
        subject: subjectName(settled.itemId),
      });
      record = settled;
      needsAck = true;
      syncTicker();
    }
  } catch {
    error = 'ذخیره جلسه تمرکز انجام نشد. دوباره تلاش کن.';
  } finally {
    busy = false;
  }
}

export const focusView = {
  get record() { return record; },
  get launcherOpen() { return launcherOpen; },
  get target() { return target; },
  get minimized() { return minimized; },
  get busy() { return busy; },
  get error() { return error; },
  get notice() { return notice; },
  get returnFocus() { return returnFocus; },
  get needsAck() { return needsAck; },
  get remainingMs() { return record ? remainingMs(record, nowMs) : 0; },
  get isActive() { return record !== null && record.finishedAt === null; },
  async recover() {
    const repo = app.repository;
    if (!repo) return;
    nowMs = Date.now();
    const res = await recoverFocus(repo, nowMs);
    if (res.kind === 'none') return;
    if (res.kind === 'invalid') {
      notice = 'جلسه تمرکز قبلی نامعتبر بود و پاک شد.';
      return;
    }
    record = res.record;
    if (res.kind === 'settled' || res.kind === 'already-settled') {
      needsAck = true;
      minimized = false;
      openOverlay('focus');
    } else {
      minimized = true;
      syncTicker();
    }
  },
  openFor(item: StudyItem, date: IsoDate, trigger: HTMLElement) {
    returnFocus = trigger;
    if (record) {
      minimized = false;
      openOverlay('focus');
      return;
    }
    target = { item, occurrenceDate: date, occurrenceKey: occurrenceKey(item, date) };
    launcherOpen = true;
  },
  openFree(trigger: HTMLElement) {
    returnFocus = trigger;
    if (record) {
      minimized = false;
      openOverlay('focus');
      return;
    }
    target = { item: null, occurrenceDate: null, occurrenceKey: null };
    launcherOpen = true;
  },
  closeLauncher() {
    launcherOpen = false;
  },
  async start(config: FocusConfig, plannedMinutes: number) {
    if (busy) return;
    busy = true;
    error = '';
    try {
      const now = Date.now();
      nowMs = now;
      const localDate = todayIso(new Date(now), 'Asia/Tehran');
      const created = target.item && target.occurrenceDate && target.occurrenceKey
        ? startFocus({
            itemId: target.item.id,
            occurrenceDate: target.occurrenceDate,
            occurrenceKey: target.occurrenceKey,
            localDate,
            title: target.item.title,
            config,
            plannedMinutes,
            now,
          })
        : startFocus({
            itemId: null,
            occurrenceDate: null,
            occurrenceKey: null,
            localDate,
            title: 'مطالعه آزاد پومودورو',
            config,
            plannedMinutes,
            now,
          });
      await persist(created);
      launcherOpen = false;
      minimized = false;
      needsAck = false;
      openOverlay('focus');
    } catch {
      error = 'شروع تمرکز ذخیره نشد. دوباره تلاش کن.';
    } finally {
      busy = false;
    }
  },
  async pause() {
    if (!record || busy) return;
    busy = true;
    error = '';
    try {
      nowMs = Date.now();
      await persist(pauseRecord(record, nowMs));
    } catch {
      error = 'توقف موقت ذخیره نشد.';
    } finally {
      busy = false;
    }
  },
  async resume() {
    if (!record || busy) return;
    busy = true;
    error = '';
    try {
      nowMs = Date.now();
      await persist(resumeRecord(record, nowMs));
    } catch {
      error = 'ادامه تمرکز ذخیره نشد.';
    } finally {
      busy = false;
    }
  },
  async add(minutes: number) {
    if (!record || busy) return;
    busy = true;
    error = '';
    try {
      nowMs = Date.now();
      await persist(addMinutes(record, minutes, nowMs));
    } catch {
      error = 'افزایش زمان ذخیره نشد.';
    } finally {
      busy = false;
    }
  },
  async skip() {
    if (!record || record.phase === 'WORK' || busy) return;
    busy = true;
    error = '';
    try {
      nowMs = Date.now();
      await persist(skipBreak(record, nowMs, todayIso(new Date(nowMs), 'Asia/Tehran')));
    } catch {
      error = 'رد کردن استراحت ذخیره نشد.';
    } finally {
      busy = false;
    }
  },
  async finishEarly() {
    if (!record || busy) return false;
    busy = true;
    error = '';
    try {
      const repo = app.repository;
      if (!repo) throw new Error('Repository unavailable');
      nowMs = Date.now();
      const finished = finishFocus(record, nowMs);
      await repo.commitFocus(finished, {
        nextFocus: finished,
        logWork: finished.phase === 'WORK',
        subject: subjectName(finished.itemId),
      });
      record = finished;
      needsAck = true;
      syncTicker();
      return true;
    } catch {
      error = 'پایان جلسه ذخیره نشد.';
      return false;
    } finally {
      busy = false;
    }
  },
  async cancel() {
    if (!record || busy) return;
    busy = true;
    error = '';
    try {
      await persist(cancelFocus(record));
      needsAck = false;
      minimized = false;
      if (nav.overlay === 'focus') closeOverlay();
      returnFocus?.focus({ preventScroll: true });
    } catch {
      error = 'لغو تمرکز انجام نشد.';
    } finally {
      busy = false;
    }
  },
  minimize() {
    minimized = true;
    if (nav.overlay === 'focus') closeOverlay();
  },
  restore(trigger?: HTMLElement) {
    if (trigger) returnFocus = trigger;
    minimized = false;
    openOverlay('focus');
  },
  async acknowledge() {
    if (busy) return;
    busy = true;
    error = '';
    try {
      await persist(null);
      needsAck = false;
      minimized = false;
      if (nav.overlay === 'focus') closeOverlay();
      returnFocus?.focus({ preventScroll: true });
    } catch {
      error = 'بستن گزارش ذخیره نشد. دوباره تلاش کن.';
    } finally {
      busy = false;
    }
  },
  clearNotice() { notice = ''; },
  handleVisibilityChange() {
    if (!document.hidden) void tick(Date.now());
  },
};
