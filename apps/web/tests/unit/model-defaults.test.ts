import { describe, expect, it, vi } from 'vitest';

import {
  completionKey,
  createStudyItem,
  defaultPreferences,
  emptyBackup,
  firstRunPreferences,
  newId,
  taskPriorityFromRaw,
} from '../../src/lib/domain/model';

describe('canonical model', () => {
  it('fills every serialized StudyItem field from the Android defaults', () => {
    expect(createStudyItem({ id: 'item-a', title: 'شیمی' })).toStrictEqual({
      id: 'item-a',
      legacyTaskId: null,
      planId: null,
      phaseId: null,
      subjectId: null,
      title: 'شیمی',
      notes: '',
      estimatedMinutes: 25,
      priority: 'P4',
      difficulty: 2,
      scheduledDate: null,
      originalDate: null,
      recurrence: null,
      deps: [],
      tags: [],
      sourceNote: '',
      status: 'TODO',
      sortOrder: 0,
      isArchived: false,
      createdAt: 0,
      updatedAt: 0,
      deletedAt: null,
      scheduledTime: null,
      isReviewItem: false,
    });
  });

  it('preserves supplied values and explicit nulls', () => {
    const input = {
      id: 'item-a',
      title: 'شیمی',
      estimatedMinutes: 0,
      priority: 'P2',
      scheduledDate: null,
      subjectId: 'grp-a',
      originalDate: '2026-12-08',
      deletedAt: 42,
    } as const;

    expect(createStudyItem(input)).toMatchObject(input);
  });

  it('gives each new item its own default arrays', () => {
    const first = createStudyItem({ id: 'item-a', title: 'شیمی' });
    first.tags.push('test');
    first.deps.push('item-b');

    expect(createStudyItem({ id: 'item-c', title: 'فیزیک' })).toMatchObject({
      tags: [],
      deps: [],
    });
  });

  it('uses the wire defaults for an empty preference block', () => {
    expect(defaultPreferences()).toStrictEqual({
      darkMode: 'system',
      oledBlack: false,
      dynamicColor: false,
      calmMotion: false,
      accentPreset: 'lavender',
      soundEffectsEnabled: true,
      ambientNoiseMode: 'off',
      finishBellStyle: 'chime',
      floorShieldDefault: false,
      reminderEnabled: false,
      reminderHour: 21,
      reminderMinute: 0,
      enabledOccasionCategories: [],
      reviewBoxEnabled: false,
      fabOnRight: true,
      dailyFocusGoalMinutes: null,
    });
  });

  it('starts a new installation with the bejonb palette and all occasion categories', () => {
    const first = firstRunPreferences();
    expect(first).toMatchObject({
      accentPreset: 'bejonb',
      dailyFocusGoalMinutes: 0,
      enabledOccasionCategories: [
        'IRAN_NATIONAL_ANCIENT',
        'RELIGIOUS',
        'WORLD_FAMOUS',
        'ON_THIS_DAY_BIO',
      ],
    });

    first.enabledOccasionCategories.pop();
    expect(firstRunPreferences().enabledOccasionCategories).toHaveLength(4);
    expect(defaultPreferences().enabledOccasionCategories).toEqual([]);
  });

  it.each([
    ['P1', 'P1'], ['essential', 'P1'], ['  Floor  ', 'P1'], ['URGENT', 'P1'], ['1', 'P1'],
    ['P2', 'P2'], ['high', 'P2'], ['2', 'P2'],
    ['P3', 'P3'], ['medium', 'P3'], ['3', 'P3'],
    ['P4', 'P4'], ['NORMAL', 'P4'], ['TARGET', 'P4'], ['BONUS', 'P4'],
    ['STRETCH', 'P4'], ['LOW', 'P4'], ['4', 'P4'],
    ['unknown', 'P4'], ['  ', 'P4'], [null, 'P4'], [undefined, 'P4'],
  ] as const)('normalizes priority %s to %s', (raw, expected) => {
    expect(taskPriorityFromRaw(raw)).toBe(expected);
  });

  it('creates an empty v3 snapshot with the supplied export timestamp', () => {
    expect(emptyBackup(0)).toStrictEqual({
      schemaVersion: 3,
      exportedAt: 0,
      subjects: {},
      studyPlans: {},
      studyItems: {},
      itemCompletions: {},
      goalEvents: {},
      dayOverrides: {},
      studySessions: {},
      errorCards: {},
      mockResults: {},
      preferences: null,
    });
  });

  it('uses the current timestamp when none is supplied', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(12345);
      expect(emptyBackup().exportedAt).toBe(12345);
    } finally {
      vi.useRealTimers();
    }
  });

  it('generates distinct IDs with the requested prefix and UUID suffix', () => {
    const first = newId('item');
    expect(first).toEqual(expect.stringMatching(/^item-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/));
    expect(newId('item')).not.toBe(first);
  });

  it('keys one-off completions by ONCE and recurring completions by date', () => {
    expect(completionKey('item-a', false, '2026-12-08')).toBe('item-a|ONCE');
    expect(completionKey('item-a', true, '2026-12-08')).toBe('item-a|2026-12-08');
  });
});
