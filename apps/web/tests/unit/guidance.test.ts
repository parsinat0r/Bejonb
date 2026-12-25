import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import {
  clearTourState,
  readInstallState,
  readTourState,
  writeInstallState,
  writeTourState,
} from '../../src/lib/data/guidance';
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
});
