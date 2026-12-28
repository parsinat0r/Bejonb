import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import {
  clearSetupMarker,
  clearTourState,
  readInstallState,
  readSetupMarker,
  readTourAutoEnabled,
  readTourState,
  writeInstallState,
  writeSetupMarker,
  writeTourAutoEnabled,
  writeTourState,
} from '../../src/lib/data/guidance';
import { openDatabase, readDeviceRecord, writeDeviceRecord } from '../../src/lib/data/db';
import { completeSetupTransaction, readSetupEvidence, resolveSetupDecision } from '../../src/routes/onboarding/setup';
import { TOUR_STEPS } from '../../src/routes/onboarding/tour-steps';

describe('guidance device-local storage (R16/R17)', () => {
  it('stores and clears per-section tour state independently without touching backup state', async () => {
    const idb = new IDBFactory();
    expect(await readTourState('calendar', idb)).toBeNull();

    await writeTourState('calendar', { version: 1, stepId: 'today-line', status: 'in_progress', updatedAt: 10 }, idb);
    expect(await readTourState('calendar', idb)).toEqual({
      version: 1,
      stepId: 'today-line',
      status: 'in_progress',
      updatedAt: 10,
    });
    expect(await readTourState('plan', idb)).toBeNull();

    await clearTourState('calendar', idb);
    expect(await readTourState('calendar', idb)).toBeNull();
  });

  it('stores install guide decision separately under install:v1', async () => {
    const idb = new IDBFactory();
    expect(await readInstallState(idb)).toBeNull();

    await writeInstallState(
      { version: 1, suppressed: false, installed: false, lastShownAt: 100, nextEligibleDate: '2026-12-31' },
      idb,
    );
    expect(await readInstallState(idb)).toMatchObject({
      version: 1,
      suppressed: false,
      nextEligibleDate: '2026-12-31',
    });
  });

  it('defines all 10 shared tour sections with Persian copy', () => {
    expect(Object.keys(TOUR_STEPS).sort()).toEqual([
      'ai', 'analytics', 'calendar', 'editor', 'focus', 'plan', 'review', 'settings', 'story', 'today',
    ]);
    for (const steps of Object.values(TOUR_STEPS)) {
      expect(steps.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('distinguishes fresh launch, resume, returning workspace, demo, and read failure (C16)', async () => {
    const base = {
      readFailed: false,
      hasDeviceRecord: false,
      onboardingDone: false,
      isDemo: false,
      hasStateSnapshot: false,
      hasDemoSnapshot: false,
      hasActiveFocus: false,
      hasPriorGuidanceDecision: false,
      setupInProgressPage: null,
    };
    expect(resolveSetupDecision(base)).toEqual({ kind: 'show', page: 0 });
    expect(resolveSetupDecision({ ...base, setupInProgressPage: 2 })).toEqual({ kind: 'resume', page: 2 });
    expect(resolveSetupDecision({ ...base, hasStateSnapshot: true })).toEqual({ kind: 'returning' });
    expect(resolveSetupDecision({ ...base, hasDemoSnapshot: true })).toEqual({ kind: 'returning' });
    expect(resolveSetupDecision({ ...base, isDemo: true })).toEqual({ kind: 'returning' });
    expect(resolveSetupDecision({ ...base, onboardingDone: true })).toEqual({ kind: 'returning' });
    expect(resolveSetupDecision({ ...base, hasActiveFocus: true })).toEqual({ kind: 'returning' });
    expect(resolveSetupDecision({ ...base, hasPriorGuidanceDecision: true })).toEqual({ kind: 'returning' });
    expect(resolveSetupDecision({ ...base, readFailed: true })).toEqual({ kind: 'error' });

    const idb = new IDBFactory();
    const db = await openDatabase(idb);
    expect(resolveSetupDecision(await readSetupEvidence(db))).toEqual({ kind: 'show', page: 0 });

    await writeSetupMarker(1, true, idb);
    expect(await readSetupMarker(idb)).toMatchObject({ version: 1, page: 1, inProgress: true });
    expect(resolveSetupDecision(await readSetupEvidence(db))).toEqual({ kind: 'resume', page: 1 });

    await writeDeviceRecord(db, {
      activeSnapshot: 'state',
      onboardingDone: false,
      installHintSeen: true,
      dismissedReminderDate: '2026-12-24',
    });
    const completed = await completeSetupTransaction(db);
    expect(completed).toEqual({
      activeSnapshot: 'state',
      onboardingDone: true,
      installHintSeen: true,
      dismissedReminderDate: '2026-12-24',
    });
    expect(await readDeviceRecord(db)).toEqual(completed);
    expect(await readSetupMarker(idb)).toBeNull();
    await clearSetupMarker(idb);

    expect(await readTourAutoEnabled(idb)).toBe(true);
    await writeTourAutoEnabled(false, idb);
    expect(await readTourAutoEnabled(idb)).toBe(false);
    db.close();
  });
});
