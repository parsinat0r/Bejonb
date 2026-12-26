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
import { createFocusMedia, type AmbientMode, type FocusMedia } from '../services/focus-media';
import { recoverFocus } from '../services/focus-store';
import { app } from './app.svelte';
import { closeOverlay, nav, openOverlay } from './navigation.svelte';

export interface FocusTarget {
  item: StudyItem | null;
  occurrenceDate: IsoDate | null;
  occurrenceKey: string | null;
}

const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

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

// Single FocusMedia lifetime shared across launcher preview and active session.
let media: FocusMedia | null = null;
let ambient = $state<AmbientMode>('off');
let soundMuted = $state(false);
let soundError = $state('');
let previewActive = false;

function ensureMedia(): FocusMedia {
  media ??= createFocusMedia({
    soundEnabled: () => !soundMuted && app.preferences.soundEffectsEnabled,
  });
  return media;
}

function stopAudio(clearLock = false) {
  soundError = '';
  media?.stopAudio();
  if (clearLock) {
    media?.clearLockScreen();
    media?.releaseWakeLock();
  }
}

function disposeMedia() {
  soundError = '';
  previewActive = false;
  media?.dispose();
  media = null;
}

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

function syncLockScreen(current: FocusRecord) {
  if (!media || minimized || needsAck || document.hidden) return;
  media.setLockScreen(current, remainingMs(current, nowMs), {
    play: () => void focusView.resume(),
    pause: () => void focusView.pause(),
    seekforward: () => void focusView.add(5),
  });
}

async function persist(next: FocusRecord | null) {
  const repo = app.repository;
  if (!repo) throw new Error('Repository unavailable');
  await repo.setActiveFocus(next);
  record = next;
  syncTicker();
}

async function playWorkFinish(settled: FocusRecord) {
  stopAudio(false);
  if (settled.phase !== 'WORK' || document.hidden || minimized) return;
  const controller = ensureMedia();
  controller.notify(settled.phase);
  if (!soundMuted && app.preferences.soundEffectsEnabled) {
    await controller.playFinish(app.preferences.finishBellStyle);
  }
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
      const next = advancePhase(settled, at, todayIso(new Date(at), deviceZone()));
      await repo.commitFocus(settled, {
        nextFocus: next,
        logWork: settled.phase === 'WORK',
        subject: subjectName(settled.itemId),
      });
      record = next;
      syncTicker();
      stopAudio(false);
      syncLockScreen(next);
      if (settled.phase === 'WORK' && !minimized) {
        void playWorkFinish(settled);
      }
    } else {
      await repo.commitFocus(settled, {
        nextFocus: settled,
        logWork: settled.phase === 'WORK',
        subject: subjectName(settled.itemId),
      });
      record = settled;
      needsAck = true;
      syncTicker();
      void playWorkFinish(settled);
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
  get ambient() { return ambient; },
  get soundMuted() { return soundMuted; },
  get soundError() { return soundError; },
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
    stopAudio(true);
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
    ambient = app.preferences.ambientNoiseMode;
    soundMuted = false;
    soundError = '';
    previewActive = true;
    target = { item, occurrenceDate: date, occurrenceKey: occurrenceKey(item, date) };
    launcherOpen = true;
  },
  async startDirect(item: StudyItem, date: IsoDate, trigger: HTMLElement) {
    if (busy) return;
    returnFocus = trigger;
    const key = occurrenceKey(item, date);
    if (record && record.finishedAt === null) {
      notice = record.itemId === item.id && record.occurrenceKey === key ? '' : 'یه تمرکز دیگه بازه. اول اون رو تموم کن.';
      minimized = false;
      openOverlay('focus');
      syncLockScreen(record);
      return;
    }
    notice = '';
    ambient = app.preferences.ambientNoiseMode;
    soundMuted = false;
    soundError = '';
    previewActive = false;
    target = { item, occurrenceDate: date, occurrenceKey: key };
    const mins = Math.max(1, item.estimatedMinutes);
    await this.start({ mode: 'SINGLE' }, mins);
  },
  openFree(trigger: HTMLElement) {
    returnFocus = trigger;
    if (record) {
      minimized = false;
      openOverlay('focus');
      return;
    }
    ambient = app.preferences.ambientNoiseMode;
    soundMuted = false;
    soundError = '';
    previewActive = true;
    target = { item: null, occurrenceDate: null, occurrenceKey: null };
    launcherOpen = true;
  },
  closeLauncher() {
    launcherOpen = false;
    if (previewActive && !record) disposeMedia();
  },
  async selectAmbient(mode: AmbientMode) {
    ambient = mode;
    soundError = '';
    if (mode === 'off') {
      media?.stopAudio();
      return;
    }
    if (soundMuted) return;
    const canPlayPreview = launcherOpen && previewActive;
    const canPlaySession = record !== null && !minimized && !needsAck && record.phase === 'WORK' && record.anchor.kind === 'running' && !document.hidden;
    if (!canPlayPreview && !canPlaySession) return;
    const ok = await ensureMedia().setAmbient(mode);
    if (!ok && ambient === mode && !soundMuted && (canPlayPreview ? launcherOpen : !minimized && record)) {
      soundError = 'صدا پخش نشد. دوباره امتحان کن.';
    }
  },
  async toggleMute() {
    soundMuted = !soundMuted;
    soundError = '';
    if (soundMuted) {
      stopAudio(false);
      return;
    }
    if (ambient === 'off') return;
    const canPlaySession = record !== null && !minimized && !needsAck && record.phase === 'WORK' && record.anchor.kind === 'running' && !document.hidden;
    if (canPlaySession || (launcherOpen && previewActive)) {
      const ok = await ensureMedia().setAmbient(ambient);
      if (!ok && !soundMuted) soundError = 'صدا پخش نشد. دوباره امتحان کن.';
    }
  },
  async requestNotifications() {
    return ensureMedia().requestNotificationPermission();
  },
  acquireWakeLock() {
    if (record && !minimized && !needsAck && !document.hidden) {
      void ensureMedia().acquireWakeLock();
    }
  },
  releaseWakeLock() {
    media?.releaseWakeLock();
  },
  stopAudio() {
    stopAudio(true);
  },
  handleOverlayDismissed() {
    stopAudio(true);
    if (record && !needsAck) {
      minimized = true;
    }
  },
  async start(config: FocusConfig, plannedMinutes: number) {
    if (busy) return;
    busy = true;
    error = '';
    try {
      const now = Date.now();
      nowMs = now;
      const localDate = todayIso(new Date(now), deviceZone());
      const defaultTitle = config.mode === 'POMODORO' ? 'پومودوروی آزاد' : 'تمرکز آزاد';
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
            title: defaultTitle,
            config,
            plannedMinutes,
            now,
          });
      await persist(created);
      previewActive = false;
      launcherOpen = false;
      minimized = false;
      needsAck = false;
      openOverlay('focus');
      syncLockScreen(created);
      if (ambient !== 'off' && !soundMuted && created.phase === 'WORK') {
        const ok = await ensureMedia().setAmbient(ambient);
        if (!soundMuted && !minimized && record === created) {
          soundError = ok ? '' : 'صدا پخش نشد. دوباره امتحان کن.';
        }
      }
    } catch {
      disposeMedia();
      error = 'شروع تمرکز ذخیره نشد. دوباره تلاش کن.';
    } finally {
      busy = false;
    }
  },
  async pause() {
    if (!record || busy) return;
    busy = true;
    error = '';
    stopAudio(false);
    try {
      nowMs = Date.now();
      const next = pauseRecord(record, nowMs);
      await persist(next);
      syncLockScreen(next);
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
      const next = resumeRecord(record, nowMs);
      await persist(next);
      syncLockScreen(next);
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
    stopAudio(false);
    try {
      nowMs = Date.now();
      const next = skipBreak(record, nowMs, todayIso(new Date(nowMs), deviceZone()));
      await persist(next);
      syncLockScreen(next);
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
    stopAudio(true);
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
    disposeMedia();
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
    stopAudio(true);
    minimized = true;
    if (nav.overlay === 'focus') closeOverlay();
  },
  restore(trigger?: HTMLElement) {
    if (trigger) returnFocus = trigger;
    minimized = false;
    openOverlay('focus');
    if (record) syncLockScreen(record);
  },
  async acknowledge() {
    if (busy) return;
    busy = true;
    error = '';
    disposeMedia();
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
    if (document.hidden) {
      stopAudio(true);
    } else {
      void tick(Date.now());
      if (record && !minimized && !needsAck) {
        void ensureMedia().acquireWakeLock();
        syncLockScreen(record);
      }
    }
  },
};
