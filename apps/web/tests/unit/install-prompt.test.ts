import { describe, expect, it } from 'vitest';
import {
  isEligibleForInstallGuide,
  nextEligibleAfterLater,
} from '../../src/lib/services/install-prompt';

describe('install-prompt eligibility (R17)', () => {
  it('suppresses when standalone, installed, permanently suppressed, or within 7-day deferral', () => {
    expect(isEligibleForInstallGuide({ standalone: true, state: null, legacySeen: false, today: '2026-12-24' })).toBe(false);
    expect(isEligibleForInstallGuide({ standalone: false, state: { version: 1, suppressed: false, installed: true, lastShownAt: 1, nextEligibleDate: null }, legacySeen: false, today: '2026-12-24' })).toBe(false);
    expect(isEligibleForInstallGuide({ standalone: false, state: { version: 1, suppressed: true, installed: false, lastShownAt: 1, nextEligibleDate: null }, legacySeen: false, today: '2026-12-24' })).toBe(false);
    expect(isEligibleForInstallGuide({ standalone: false, state: null, legacySeen: true, today: '2026-12-24' })).toBe(false);

    const later = nextEligibleAfterLater('2026-12-24');
    expect(later).toBe('2026-12-31');
    expect(isEligibleForInstallGuide({ standalone: false, state: { version: 1, suppressed: false, installed: false, lastShownAt: 1, nextEligibleDate: later }, legacySeen: false, today: '2026-12-30' })).toBe(false);
    expect(isEligibleForInstallGuide({ standalone: false, state: { version: 1, suppressed: false, installed: false, lastShownAt: 1, nextEligibleDate: later }, legacySeen: false, today: '2026-12-31' })).toBe(true);
  });
});
