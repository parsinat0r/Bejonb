import { isIsoDate } from '../date/gregorian';
import { newId, type IsoDate } from '../model';

export type FocusPhase = 'WORK' | 'SHORT_BREAK' | 'LONG_BREAK';

export type FocusConfig =
  | { mode: 'SINGLE' }
  | {
      mode: 'POMODORO';
      workMinutes: number;
      shortBreakMinutes: number;
      longBreakMinutes: number;
      totalRounds: number;
    };

export type FocusLink =
  | { itemId: string; occurrenceDate: IsoDate; occurrenceKey: string }
  | { itemId: null; occurrenceDate: null; occurrenceKey: null };

export type FocusAnchor =
  | { kind: 'running'; endsAt: number }
  | { kind: 'paused'; remainingMs: number };

export type FocusRecord = FocusLink & {
  sessionId: string;
  localDate: IsoDate;
  title: string;
  config: FocusConfig;
  phase: FocusPhase;
  round: number;
  anchor: FocusAnchor;
  plannedMinutes: number;
  startedAt: number;
  finishedAt: number | null;
  completed: boolean;
};

export type StartFocusInput = FocusLink & {
  sessionId?: string;
  localDate: IsoDate;
  title: string;
  config: FocusConfig;
  plannedMinutes: number;
  now: number;
};

const MINUTE_MS = 60_000;
const MIN_EARLY_FINISH_MS = 60_000;

function hasAllOrNoLink(value: { itemId?: unknown; occurrenceDate?: unknown; occurrenceKey?: unknown }): boolean {
  const present = [value.itemId, value.occurrenceDate, value.occurrenceKey].map((v) => v !== null && v !== undefined);
  if (present.every((flag) => !flag)) return true;
  if (!present.every(Boolean)) return false;
  return typeof value.itemId === 'string' && value.itemId.length > 0 &&
    typeof value.occurrenceDate === 'string' && isIsoDate(value.occurrenceDate) &&
    typeof value.occurrenceKey === 'string' && value.occurrenceKey.length > 0;
}

export function isValidFocusRecord(value: unknown): value is FocusRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<FocusRecord>;
  if (typeof r.sessionId !== 'string' || !r.sessionId) return false;
  if (typeof r.localDate !== 'string' || !isIsoDate(r.localDate)) return false;
  if (typeof r.title !== 'string') return false;
  if (!hasAllOrNoLink(r)) return false;
  if (r.phase !== 'WORK' && r.phase !== 'SHORT_BREAK' && r.phase !== 'LONG_BREAK') return false;
  if (!Number.isInteger(r.round) || (r.round ?? 0) < 1) return false;
  if (!Number.isFinite(r.plannedMinutes) || (r.plannedMinutes ?? 0) <= 0) return false;
  if (!Number.isFinite(r.startedAt)) return false;
  if (r.finishedAt !== null && !Number.isFinite(r.finishedAt)) return false;
  if (typeof r.completed !== 'boolean') return false;
  if (!r.config || (r.config.mode !== 'SINGLE' && r.config.mode !== 'POMODORO')) return false;
  if (!r.anchor || (r.anchor.kind !== 'running' && r.anchor.kind !== 'paused')) return false;
  if (r.anchor.kind === 'running' && !Number.isFinite(r.anchor.endsAt)) return false;
  if (r.anchor.kind === 'paused' && (!Number.isFinite(r.anchor.remainingMs) || r.anchor.remainingMs < 0)) return false;
  return true;
}

function durationMs(minutes: number): number {
  return Math.max(1, Math.round(minutes)) * MINUTE_MS;
}

export function sessionIdFor(record: FocusRecord): string {
  if (record.config.mode === 'POMODORO') {
    return `focus_${record.sessionId}_r${record.round}_${record.phase}`;
  }
  return `focus_${record.sessionId}`;
}

export function startFocus(input: StartFocusInput): FocusRecord {
  if (!hasAllOrNoLink(input)) {
    throw new Error('Focus link fields must all be set or all be null');
  }
  if (!isIsoDate(input.localDate)) {
    throw new RangeError(`Invalid localDate: ${input.localDate}`);
  }
  const plannedMinutes = Math.max(1, Math.round(input.plannedMinutes));
  const endsAt = input.now + durationMs(plannedMinutes);
  const link: FocusLink = input.itemId === null
    ? { itemId: null, occurrenceDate: null, occurrenceKey: null }
    : { itemId: input.itemId, occurrenceDate: input.occurrenceDate, occurrenceKey: input.occurrenceKey };
  return {
    sessionId: input.sessionId ?? newId('focus'),
    ...link,
    localDate: input.localDate,
    title: input.title,
    config: input.config,
    phase: 'WORK',
    round: 1,
    anchor: { kind: 'running', endsAt },
    plannedMinutes,
    startedAt: input.now,
    finishedAt: null,
    completed: false,
  };
}

export function remainingMs(record: FocusRecord, now: number): number {
  if (record.finishedAt !== null) return 0;
  if (record.anchor.kind === 'paused') return Math.max(0, record.anchor.remainingMs);
  const totalMs = durationMs(record.plannedMinutes);
  return Math.max(0, Math.min(totalMs, record.anchor.endsAt - now));
}

function elapsedMs(record: FocusRecord, now: number): number {
  if (record.finishedAt !== null && record.anchor.kind === 'running') {
    return Math.max(0, durationMs(record.plannedMinutes) - Math.max(0, record.anchor.endsAt - record.finishedAt));
  }
  const rem = record.anchor.kind === 'paused'
    ? Math.max(0, record.anchor.remainingMs)
    : Math.max(0, record.anchor.endsAt - now);
  return Math.max(0, durationMs(record.plannedMinutes) - rem);
}

export function recordedMinutes(record: FocusRecord): number {
  const effectiveNow = record.finishedAt ?? (record.anchor.kind === 'running' ? record.anchor.endsAt : record.startedAt);
  const elapsedSec = Math.floor(elapsedMs(record, effectiveNow) / 1000);
  return Math.floor(Math.max(60, elapsedSec) / 60);
}

export function pause(record: FocusRecord, now: number): FocusRecord {
  if (record.finishedAt !== null || record.anchor.kind === 'paused') return record;
  return { ...record, anchor: { kind: 'paused', remainingMs: remainingMs(record, now) } };
}

export function resume(record: FocusRecord, now: number): FocusRecord {
  if (record.finishedAt !== null || record.anchor.kind === 'running') return record;
  return { ...record, anchor: { kind: 'running', endsAt: now + record.anchor.remainingMs } };
}

export function addMinutes(record: FocusRecord, minutes: number, _now: number): FocusRecord {
  if (record.finishedAt !== null || !Number.isFinite(minutes) || minutes <= 0) return record;
  const extraMs = Math.round(minutes) * MINUTE_MS;
  const anchor: FocusAnchor = record.anchor.kind === 'running'
    ? { kind: 'running', endsAt: record.anchor.endsAt + extraMs }
    : { kind: 'paused', remainingMs: record.anchor.remainingMs + extraMs };
  return { ...record, plannedMinutes: record.plannedMinutes + Math.round(minutes), anchor };
}

export function settleFocus(record: FocusRecord, now: number): { record: FocusRecord; completedNow: boolean } {
  if (record.finishedAt !== null || record.anchor.kind === 'paused') {
    return { record, completedNow: false };
  }
  if (now < record.anchor.endsAt) {
    return { record, completedNow: false };
  }
  return {
    record: { ...record, finishedAt: record.anchor.endsAt, completed: true },
    completedNow: true,
  };
}

export function finishFocus(record: FocusRecord, now: number): FocusRecord {
  if (record.finishedAt !== null) return record;
  if (elapsedMs(record, now) < MIN_EARLY_FINISH_MS) {
    throw new Error('Cannot finish focus before 60 completed seconds');
  }
  const finishedAt = record.anchor.kind === 'running' ? Math.min(now, record.anchor.endsAt) : now;
  const rem = record.anchor.kind === 'paused' ? record.anchor.remainingMs : Math.max(0, record.anchor.endsAt - finishedAt);
  const completed = rem === 0;
  return { ...record, finishedAt, completed };
}

export function cancelFocus(_record: FocusRecord): null {
  return null;
}

export function advancePhase(
  record: FocusRecord,
  now: number,
  localDate: IsoDate,
  makeSessionId: () => string = () => newId('focus'),
): FocusRecord {
  if (record.config.mode !== 'POMODORO') return record;
  const { workMinutes, shortBreakMinutes, longBreakMinutes, totalRounds } = record.config;
  if (record.phase === 'WORK') {
    const isFinal = record.round >= totalRounds;
    const phase: FocusPhase = isFinal ? 'LONG_BREAK' : 'SHORT_BREAK';
    const minutes = isFinal ? longBreakMinutes : shortBreakMinutes;
    return {
      ...record,
      phase,
      plannedMinutes: minutes,
      anchor: { kind: 'running', endsAt: now + durationMs(minutes) },
      startedAt: now,
      finishedAt: null,
      completed: false,
    };
  }
  if (record.phase === 'SHORT_BREAK') {
    return {
      ...record,
      phase: 'WORK',
      round: record.round + 1,
      localDate,
      plannedMinutes: workMinutes,
      anchor: { kind: 'running', endsAt: now + durationMs(workMinutes) },
      startedAt: now,
      finishedAt: null,
      completed: false,
    };
  }
  // LONG_BREAK complete/skipped: rotate sessionId and restart at round 1.
  return {
    ...record,
    sessionId: makeSessionId(),
    phase: 'WORK',
    round: 1,
    localDate,
    plannedMinutes: workMinutes,
    anchor: { kind: 'running', endsAt: now + durationMs(workMinutes) },
    startedAt: now,
    finishedAt: null,
    completed: false,
  };
}

export function skipBreak(
  record: FocusRecord,
  now: number,
  localDate: IsoDate,
  makeSessionId: () => string = () => newId('focus'),
): FocusRecord {
  if (record.phase === 'WORK') return record;
  return advancePhase(record, now, localDate, makeSessionId);
}
