import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { defaultPreferences, firstRunPreferences } from '../../src/lib/domain/model';
import { openRepository } from '../../src/lib/data/repository';
import {
  mergeStoredPreferences,
  toWebPreferences,
  type PreferenceChange,
} from '../../src/lib/settings/preferences';

describe('preferences normalization & persistence (M8 W1)', () => {
  it('uses distinct wire vs first-run defaults for dailyFocusGoalMinutes', () => {
    expect(defaultPreferences().dailyFocusGoalMinutes).toBeNull();
    expect(firstRunPreferences().dailyFocusGoalMinutes).toBe(0);
  });

  it('normalizes missing, partial, null, and malformed fields safely', () => {
    const fresh = toWebPreferences(null);
    expect(fresh.accentPreset).toBe('bejonb');
    expect(fresh.darkMode).toBe('system');
    expect(fresh.dailyFocusGoalMinutes).toBe(0);
    expect(fresh.enabledOccasionCategories).toEqual([
      'IRAN_NATIONAL_ANCIENT',
      'RELIGIOUS',
      'WORLD_FAMOUS',
      'ON_THIS_DAY_BIO',
    ]);

    const normalized = toWebPreferences({
      darkMode: 'bad' as never,
      accentPreset: 'unknown' as never,
      ambientNoiseMode: 'invalid' as never,
      finishBellStyle: 'invalid' as never,
      dailyFocusGoalMinutes: 999,
      enabledOccasionCategories: ['RELIGIOUS', 'RELIGIOUS', 'UNKNOWN_CAT'],
    });
    expect(normalized.darkMode).toBe('system');
    expect(normalized.accentPreset).toBe('bejonb');
    expect(normalized.ambientNoiseMode).toBe('off');
    expect(normalized.finishBellStyle).toBe('chime');
    expect(normalized.dailyFocusGoalMinutes).toBe(0);
    expect(normalized.enabledOccasionCategories).toEqual(['RELIGIOUS']);
  });

  it('preserves native-only Android fields and unfamiliar occasion categories across edits', () => {
    const stored = {
      ...firstRunPreferences(),
      dynamicColor: true,
      reminderHour: 18,
      reminderMinute: 45,
      enabledOccasionCategories: ['RELIGIOUS', 'CUSTOM_FUTURE_CAT'],
    };
    const next = mergeStoredPreferences(stored, {
      key: 'enabledOccasionCategories',
      value: ['IRAN_NATIONAL_ANCIENT'],
    });
    expect(next.dynamicColor).toBe(true);
    expect(next.reminderHour).toBe(18);
    expect(next.reminderMinute).toBe(45);
    expect(next.enabledOccasionCategories).toEqual(['IRAN_NATIONAL_ANCIENT', 'CUSTOM_FUTURE_CAT']);
  });

  it('rejects invalid writes and does not alias returned arrays', () => {
    const a = toWebPreferences(null);
    a.enabledOccasionCategories.push('RELIGIOUS');
    expect(toWebPreferences(null).enabledOccasionCategories).toHaveLength(4);

    const base = firstRunPreferences();
    expect(() =>
      mergeStoredPreferences(base, { key: 'dailyFocusGoalMinutes', value: 721 }),
    ).toThrow();
    expect(() =>
      mergeStoredPreferences(base, { key: 'dailyFocusGoalMinutes', value: -1 }),
    ).toThrow();
    expect(() =>
      mergeStoredPreferences(base, { key: 'ambientNoiseMode', value: 'laser' as never }),
    ).toThrow();
    expect(() =>
      mergeStoredPreferences(base, { key: 'darkMode', value: 'neon' } as unknown as PreferenceChange),
    ).toThrow();
  });

  it('persists two rapid preference updates cleanly in repository', async () => {
    const repo = await openRepository({ indexedDB: new IDBFactory() });
    try {
      await Promise.all([
        repo.updatePreference({ key: 'dailyFocusGoalMinutes', value: 45 }),
        repo.updatePreference({ key: 'fabOnRight', value: false }),
      ]);
      const p = repo.preferences();
      expect(p.dailyFocusGoalMinutes).toBe(45);
      expect(p.fabOnRight).toBe(false);
    } finally {
      await repo.dispose();
    }
  });

  it('mutates only the targeted preference field and leaves unrelated fields intact (W7)', () => {
    const base = {
      ...firstRunPreferences(),
      dynamicColor: true,
      reminderHour: 21,
      reminderMinute: 15,
      ambientNoiseMode: 'rain' as const,
    };
    const next = mergeStoredPreferences(base, { key: 'calmMotion', value: true });
    expect(next).toEqual({ ...base, calmMotion: true });
  });
});
