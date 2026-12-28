import { describe, expect, it } from 'vitest';
import {
  addMinutes,
  advancePhase,
  cancelFocus,
  finishFocus,
  isValidFocusRecord,
  pause,
  recordedMinutes,
  remainingMs,
  resume,
  sessionIdFor,
  settleFocus,
  skipBreak,
  startFocus,
  type FocusConfig,
  type FocusRecord,
} from '../../src/lib/domain/engine/focus-timer';
import fixture from '../fixtures/android/focus-cases.json';

const POMO: FocusConfig = {
  mode: 'POMODORO',
  workMinutes: fixture.defaults.workMinutes,
  shortBreakMinutes: fixture.defaults.shortBreakMinutes,
  longBreakMinutes: fixture.defaults.longBreakMinutes,
  totalRounds: fixture.defaults.totalRounds,
};

const T0 = Date.parse('2026-12-25T20:25:00Z'); // 23:55 Asia/Tehran (+03:30)

describe('focus-timer deterministic IDs', () => {
  it.each(fixture.deterministicLogIds)('matches pinned Android log ID: $expected', (c) => {
    const config: FocusConfig = c.mode === 'POMODORO' ? POMO : { mode: 'SINGLE' };
    const record = startFocus({
      sessionId: c.sessionId,
      itemId: 'item-1',
      occurrenceDate: '2026-12-25',
      occurrenceKey: '2026-12-25',
      localDate: '2026-12-25',
      title: 'زیست',
      config,
      plannedMinutes: 25,
      now: T0,
    });
    const adjusted: FocusRecord = { ...record, round: c.round, phase: c.phase as FocusRecord['phase'] };
    expect(sessionIdFor(adjusted)).toBe(c.expected);
  });
});

describe('focus-timer links (W01)', () => {
  it('permits unlinked free Pomodoro with all three link fields null', () => {
    const record = startFocus({
      sessionId: 'free-1',
      itemId: null,
      occurrenceDate: null,
      occurrenceKey: null,
      localDate: '2026-12-25',
      title: 'مطالعه آزاد پومودورو',
      config: POMO,
      plannedMinutes: 25,
      now: T0,
    });
    expect(record.itemId).toBeNull();
    expect(record.occurrenceDate).toBeNull();
    expect(record.occurrenceKey).toBeNull();
    expect(record.localDate).toBe('2026-12-25');
    expect(isValidFocusRecord(record)).toBe(true);
  });

  it('rejects partial link fields on start and recovery validation', () => {
    expect(() => startFocus({
      sessionId: 'bad-1',
      itemId: 'item-1',
      occurrenceDate: null,
      occurrenceKey: 'ONCE',
      localDate: '2026-12-25',
      title: 'نیمه‌لینک',
      config: { mode: 'SINGLE' },
      plannedMinutes: 25,
      now: T0,
    } as never)).toThrow();

    const valid = startFocus({
      sessionId: 'free-1',
      itemId: null,
      occurrenceDate: null,
      occurrenceKey: null,
      localDate: '2026-12-25',
      title: 'آزاد',
      config: POMO,
      plannedMinutes: 25,
      now: T0,
    });
    expect(isValidFocusRecord({ ...valid, itemId: 'item-1' } as unknown)).toBe(false);
    expect(isValidFocusRecord({ ...valid, occurrenceDate: '2026-12-25' } as unknown)).toBe(false);
    expect(isValidFocusRecord({ ...valid, occurrenceKey: 'ONCE' } as unknown)).toBe(false);
  });
});

describe('focus-timer transitions', () => {
  it('handles start -> pause -> resume preserving remainingMs and deadline', () => {
    const started = startFocus({
      sessionId: 's1',
      itemId: 'item-1',
      occurrenceDate: '2026-12-25',
      occurrenceKey: 'ONCE',
      localDate: '2026-12-25',
      title: 'فیزیک',
      config: { mode: 'SINGLE' },
      plannedMinutes: 10,
      now: T0,
    });
    expect(started.anchor).toEqual({ kind: 'running', endsAt: T0 + 600_000 });
    expect(remainingMs(started, T0 + 120_000)).toBe(480_000);

    const paused = pause(started, T0 + 120_000);
    expect(paused.anchor).toEqual({ kind: 'paused', remainingMs: 480_000 });
    expect(remainingMs(paused, T0 + 300_000)).toBe(480_000);

    const resumed = resume(paused, T0 + 300_000);
    expect(resumed.anchor).toEqual({ kind: 'running', endsAt: T0 + 780_000 });
  });

  it('extends endsAt while running and remainingMs while paused without resetting session', () => {
    const started = startFocus({
      sessionId: 's2',
      itemId: null,
      occurrenceDate: null,
      occurrenceKey: null,
      localDate: '2026-12-25',
      title: 'آزاد',
      config: { mode: 'SINGLE' },
      plannedMinutes: 10,
      now: T0,
    });
    const plus5 = addMinutes(started, 5, T0 + 599_000);
    expect(plus5.sessionId).toBe('s2');
    expect(plus5.plannedMinutes).toBe(15);
    expect(plus5.anchor).toEqual({ kind: 'running', endsAt: T0 + 900_000 });

    const paused = pause(plus5, T0 + 600_000);
    const pausedPlus1 = addMinutes(paused, 1, T0 + 610_000);
    expect(pausedPlus1.anchor).toEqual({ kind: 'paused', remainingMs: 360_000 });
  });

  it('refuses early finish at 59s, permits at 60s, and floors recorded minutes excluding paused time', () => {
    const started = startFocus({
      sessionId: 's3',
      itemId: 'item-1',
      occurrenceDate: '2026-12-25',
      occurrenceKey: 'ONCE',
      localDate: '2026-12-25',
      title: 'ریاضی',
      config: { mode: 'SINGLE' },
      plannedMinutes: 10,
      now: T0,
    });
    expect(() => finishFocus(started, T0 + 59_000)).toThrow(/60/);
    const at60 = finishFocus(started, T0 + 60_000);
    expect(at60.completed).toBe(false);
    expect(at60.finishedAt).toBe(T0 + 60_000);
    expect(recordedMinutes(at60)).toBe(1);

    // Pause for 5 minutes after 2m30s elapsed -> elapsed is still 150s -> floor 2m.
    const paused = pause(started, T0 + 150_000);
    const finishedPaused = finishFocus(paused, T0 + 450_000);
    expect(recordedMinutes(finishedPaused)).toBe(2);
    expect(cancelFocus(started)).toBeNull();
  });

  it('settles once at deadline, clamps negative remaining, and survives clock jump backwards', () => {
    const started = startFocus({
      sessionId: 's4',
      itemId: null,
      occurrenceDate: null,
      occurrenceKey: null,
      localDate: '2026-12-25',
      title: 'آزاد',
      config: POMO,
      plannedMinutes: 25,
      now: T0,
    });
    // Backward clock jump does not subtract intent or crash.
    const backward = settleFocus(started, T0 - 60_000);
    expect(backward.completedNow).toBe(false);
    expect(remainingMs(started, T0 - 60_000)).toBe(25 * 60_000);

    // Past deadline across midnight settles once with anchored endsAt.
    const endsAt = T0 + 25 * 60_000;
    const first = settleFocus(started, endsAt + 120_000);
    expect(first.completedNow).toBe(true);
    expect(first.record.completed).toBe(true);
    expect(first.record.finishedAt).toBe(endsAt);
    expect(remainingMs(first.record, endsAt + 120_000)).toBe(0);
    expect(recordedMinutes(first.record)).toBe(25);
    expect(first.record.localDate).toBe('2026-12-25'); // Frozen start date!

    // Duplicate settle is a no-op.
    const second = settleFocus(first.record, endsAt + 240_000);
    expect(second.completedNow).toBe(false);
  });

  it('advances Pomodoro phases and rotates sessionId only after long break', () => {
    const work1 = startFocus({
      sessionId: 'cycle-1',
      itemId: null,
      occurrenceDate: null,
      occurrenceKey: null,
      localDate: '2026-12-25',
      title: 'آزاد',
      config: POMO,
      plannedMinutes: 25,
      now: T0,
    });
    const break1 = advancePhase(work1, T0 + 25 * 60_000, '2026-12-26', () => 'cycle-2');
    expect(break1.phase).toBe('SHORT_BREAK');
    expect(break1.round).toBe(1);
    expect(break1.sessionId).toBe('cycle-1');
    expect(break1.plannedMinutes).toBe(5);

    const work2 = skipBreak(break1, T0 + 26 * 60_000, '2026-12-26', () => 'cycle-2');
    expect(work2.phase).toBe('WORK');
    expect(work2.round).toBe(2);
    expect(work2.sessionId).toBe('cycle-1');
    expect(work2.localDate).toBe('2026-12-26'); // Frozen new WORK start date.

    const work4 = { ...work2, round: 4, phase: 'WORK' as const };
    const longBreak = advancePhase(work4, T0 + 90 * 60_000, '2026-12-26', () => 'cycle-2');
    expect(longBreak.phase).toBe('LONG_BREAK');
    expect(longBreak.round).toBe(4);
    expect(longBreak.sessionId).toBe('cycle-1');
    expect(longBreak.plannedMinutes).toBe(15);

    const nextCycle = advancePhase(longBreak, T0 + 105 * 60_000, '2026-12-26', () => 'cycle-2');
    expect(nextCycle.phase).toBe('WORK');
    expect(nextCycle.round).toBe(1);
    expect(nextCycle.sessionId).toBe('cycle-2'); // Rotated!
  });
});
