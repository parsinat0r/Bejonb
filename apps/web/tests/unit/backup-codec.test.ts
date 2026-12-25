import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createStudyItem, emptyBackup, firstRunPreferences } from '../../src/lib/domain/model';
import { MAX_BACKUP_BYTES } from '../../src/lib/backup/schema';
import { parseBackup } from '../../src/lib/backup/validate';
import { mergeBackup, replaceRecords } from '../../src/lib/backup/merge';

const fixture = (name: string) =>
  readFileSync(resolve(process.cwd(), 'tests/fixtures/android', name), 'utf8');

describe('parseBackup (Task 8.2)', () => {
  it('parses v1, v2, and v3 fixtures with Kotlin defaults and priority aliases', () => {
    const v3 = parseBackup(fixture('backup-v3.json'));
    expect(v3.ok).toBe(true);
    if (v3.ok) {
      expect(v3.value.schemaVersion).toBe(3);
      expect(v3.value.studyItems['item-1']?.priority).toBe('P1');
      expect(v3.value.preferences?.dynamicColor).toBe(true);
      expect(v3.value.preferences?.dailyFocusGoalMinutes).toBe(90);
    }

    const v2 = parseBackup(fixture('backup-v2.json'));
    expect(v2.ok).toBe(true);
    if (v2.ok) {
      expect(v2.value.schemaVersion).toBe(3);
      expect(v2.value.exportedAt).toBe(0);
      expect(v2.value.studyItems['item-v2']?.priority).toBe('P2');
      expect(v2.value.preferences?.accentPreset).toBe('lavender');
      expect(v2.value.preferences?.enabledOccasionCategories).toEqual([]);
      expect(v2.value.preferences?.dailyFocusGoalMinutes).toBeNull();
    }

    const v1 = parseBackup(fixture('backup-v1.json'));
    expect(v1.ok).toBe(true);
    if (v1.ok) {
      expect(v1.value.studyItems['item-v1']?.priority).toBe('P1');
      expect(v1.value.preferences).toBeNull();
    }

    for (const parsed of [v1, v2, v3]) {
      if (!parsed.ok) throw new Error('Expected a valid pinned backup fixture');
      expect(parseBackup(JSON.stringify(parsed.value))).toEqual(parsed);
    }
  });

  it('rejects empty text, unsupported versions, malformed JSON, arrays, and >16 MiB payloads', () => {
    const empty = parseBackup('   ');
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.error.message).toBe('فایل پشتیبان خالیه.');

    const v4 = parseBackup(JSON.stringify({ schemaVersion: 4 }));
    expect(v4.ok).toBe(false);
    if (!v4.ok) expect(v4.error.message).toBe('نسخه فایل پشتیبان (4) پشتیبانی نمی‌شه.');

    const v0 = parseBackup(JSON.stringify({ schemaVersion: 0 }));
    expect(v0.ok).toBe(false);
    if (!v0.ok) expect(v0.error.message).toBe('نسخه فایل پشتیبان (0) پشتیبانی نمی‌شه.');

    const badJson = parseBackup('{nope');
    expect(badJson.ok).toBe(false);

    const arr = parseBackup('[]');
    expect(arr.ok).toBe(false);

    const prefix = '{"x":"';
    const suffix = '"}';
    const maxAscii = prefix + 'a'.repeat(MAX_BACKUP_BYTES - prefix.length - suffix.length) + suffix;
    expect(parseBackup(maxAscii).ok).toBe(true);
    const overAscii = prefix + 'a'.repeat(MAX_BACKUP_BYTES - prefix.length - suffix.length + 1) + suffix;
    const tooBig = parseBackup(overAscii);
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.error.message).toBe('حجم فایل پشتیبان بیشتر از حد مجازه.');

    // Multibyte UTF-8: 'ب' is 2 bytes in UTF-8
    const overUtf8 = prefix + 'ب'.repeat(Math.floor(MAX_BACKUP_BYTES / 2)) + suffix;
    expect(parseBackup(overUtf8).ok).toBe(false);
  });

  it('ignores unknown keys, normalizes unknown priority strings to P4, and rejects explicit null priority', () => {
    const ok = parseBackup(JSON.stringify({
      unknownTop: { foo: 1 },
      studyItems: {
        i1: { id: 'i1', title: 'کار', priority: 'MY_CUSTOM_PRIO', extraKey: 42, updatedAt: 10 },
      },
    }));
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.value.schemaVersion).toBe(3);
      expect(ok.value.studyItems['i1']?.priority).toBe('P4');
    }

    const badPrio = parseBackup(JSON.stringify({
      studyItems: { i1: { id: 'i1', title: 'کار', priority: null, updatedAt: 10 } },
    }));
    expect(badPrio.ok).toBe(false);
  });

  it('rejects invalid dates, negative durations, and invalid dailyFocusGoalMinutes', () => {
    expect(parseBackup(JSON.stringify({
      studyItems: { i1: { id: 'i1', title: 'کار', scheduledDate: '2026-02-30', updatedAt: 10 } },
    })).ok).toBe(false);

    expect(parseBackup(JSON.stringify({
      studyItems: { i1: { id: 'i1', title: 'کار', estimatedMinutes: -5, updatedAt: 10 } },
    })).ok).toBe(false);

    expect(parseBackup(JSON.stringify({
      preferences: { dailyFocusGoalMinutes: 721 },
    })).ok).toBe(false);
  });
});

describe('mergeBackup & replaceRecords (Task 8.2)', () => {
  it('merges by updatedAt LWW, keeps local on ties, honors tombstones, and is idempotent', () => {
    const local = emptyBackup(100);
    local.preferences = { ...firstRunPreferences(), dailyFocusGoalMinutes: 60 };
    local.studyItems['tie'] = createStudyItem({ id: 'tie', title: 'محلی', updatedAt: 50 });
    local.studyItems['old'] = createStudyItem({ id: 'old', title: 'قدیمی', updatedAt: 20 });
    local.studyItems['del'] = createStudyItem({ id: 'del', title: 'حذف‌نشده', updatedAt: 10 });

    const incoming = emptyBackup(200);
    incoming.preferences = {
      ...firstRunPreferences(),
      accentPreset: 'ocean',
      enabledOccasionCategories: [],
      dailyFocusGoalMinutes: null,
    };
    incoming.studyItems['tie'] = createStudyItem({ id: 'tie', title: 'ورودی', updatedAt: 50 });
    incoming.studyItems['old'] = createStudyItem({ id: 'old', title: 'جدید', updatedAt: 80 });
    incoming.studyItems['del'] = createStudyItem({ id: 'del', title: 'حذف‌نشده', updatedAt: 90, deletedAt: 90 });
    incoming.studyItems['add'] = createStudyItem({ id: 'add', title: 'اضافه', updatedAt: 10 });

    const merged = mergeBackup(local, incoming);
    expect(merged.snapshot.studyItems['tie']?.title).toBe('محلی');
    expect(merged.snapshot.studyItems['old']?.title).toBe('جدید');
    expect(merged.snapshot.studyItems['del']?.deletedAt).toBe(90);
    expect(merged.snapshot.studyItems['add']?.title).toBe('اضافه');

    // Empty incoming categories & null dailyFocusGoalMinutes keep local values!
    expect(merged.snapshot.preferences?.accentPreset).toBe('ocean');
    expect(merged.snapshot.preferences?.enabledOccasionCategories).toHaveLength(4);
    expect(merged.snapshot.preferences?.dailyFocusGoalMinutes).toBe(60);

    expect(merged.counts.addedTasks).toBe(1);
    expect(merged.counts.updatedTasks).toBe(2);

    // Idempotent when applied twice
    const twice = mergeBackup(merged.snapshot, incoming);
    expect(twice.counts.addedTasks).toBe(0);
    expect(twice.counts.updatedTasks).toBe(0);

    // Original local object untouched
    expect(local.studyItems['old']?.title).toBe('قدیمی');
  });

  it('replaces all records while preserving local goal and categories when incoming omits them', () => {
    const local = emptyBackup(100);
    local.preferences = { ...firstRunPreferences(), dailyFocusGoalMinutes: 45 };
    local.studyItems['local-only'] = createStudyItem({ id: 'local-only', title: 'محلی', updatedAt: 100 });

    const incoming = emptyBackup(200);
    incoming.studyItems['new-only'] = createStudyItem({ id: 'new-only', title: 'جدید', updatedAt: 200 });
    incoming.preferences = {
      ...firstRunPreferences(),
      darkMode: 'dark',
      enabledOccasionCategories: [],
      dailyFocusGoalMinutes: null,
    };

    const replaced = replaceRecords(local, incoming);
    expect(replaced.snapshot.studyItems['local-only']).toBeUndefined();
    expect(replaced.snapshot.studyItems['new-only']?.title).toBe('جدید');
    expect(replaced.snapshot.preferences?.darkMode).toBe('dark');
    expect(replaced.snapshot.preferences?.dailyFocusGoalMinutes).toBe(45);
    expect(replaced.snapshot.preferences?.enabledOccasionCategories).toHaveLength(4);
  });
});
