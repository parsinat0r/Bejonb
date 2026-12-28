import type { UniversalBackupSnapshot } from '../domain/model';
import { mergeBackup, replaceRecords } from './merge';
import { backupError, MAX_BACKUP_BYTES, type BackupCounts, type BackupError, type Result } from './schema';
import { parseBackup } from './validate';

export type ImportMode = 'merge' | 'replace';

export interface ImportPlan {
  incoming: UniversalBackupSnapshot;
  schemaVersion: number;
  exportedAt: number;
  hasPreferences: boolean;
  emptyIncomingCategories: boolean;
  merge: { snapshot: UniversalBackupSnapshot; counts: BackupCounts };
  replace: { snapshot: UniversalBackupSnapshot; counts: BackupCounts };
}

export function exportSnapshot(state: UniversalBackupSnapshot, exportedAt = Date.now()): Blob {
  const canonical: UniversalBackupSnapshot = {
    schemaVersion: 3,
    exportedAt,
    subjects: state.subjects,
    studyPlans: state.studyPlans,
    studyItems: state.studyItems,
    itemCompletions: state.itemCompletions,
    goalEvents: state.goalEvents,
    dayOverrides: state.dayOverrides,
    studySessions: state.studySessions,
    errorCards: state.errorCards,
    mockResults: state.mockResults,
    preferences: state.preferences,
  };
  return new Blob([JSON.stringify(canonical)], { type: 'application/json' });
}

export async function prepareImport(
  file: File,
  localState: UniversalBackupSnapshot,
): Promise<Result<ImportPlan, BackupError>> {
  if (file.size === 0) return { ok: false, error: backupError('EMPTY') };
  if (file.size > MAX_BACKUP_BYTES) return { ok: false, error: backupError('TOO_LARGE') };

  let text: string;
  try {
    text = await file.text();
  } catch {
    return { ok: false, error: backupError('MALFORMED_JSON') };
  }

  const parsed = parseBackup(text);
  if (!parsed.ok) return parsed;

  const incoming = parsed.value;
  return {
    ok: true,
    value: {
      incoming,
      schemaVersion: incoming.schemaVersion,
      exportedAt: incoming.exportedAt,
      hasPreferences: incoming.preferences !== null,
      emptyIncomingCategories:
        incoming.preferences !== null && incoming.preferences.enabledOccasionCategories.length === 0,
      merge: mergeBackup(localState, incoming),
      replace: replaceRecords(localState, incoming),
    },
  };
}
