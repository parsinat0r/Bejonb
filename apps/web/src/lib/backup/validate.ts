import { isIsoDate } from '../domain/date/gregorian';
import type { UniversalBackupSnapshot } from '../domain/model';
import { migrateBackup } from './migrations';
import { backupError, MAX_BACKUP_BYTES, type BackupError, type Result } from './schema';

const SUPPORTED_VERSIONS = new Set([1, 2, 3]);
const DARK_MODES = new Set(['system', 'light', 'dark']);
const AMBIENT_MODES = new Set(['off', 'white', 'brown', 'rain', 'wind']);
const BELL_STYLES = new Set(['chime', 'bell', 'ping']);
const encoder = new TextEncoder();

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function validRawPrefs(raw: unknown): BackupError | null {
  if (raw === undefined || raw === null) return null;
  if (!isObj(raw)) return backupError('INVALID_RECORD', 'preferences');
  if (raw.darkMode !== undefined && (typeof raw.darkMode !== 'string' || !DARK_MODES.has(raw.darkMode))) {
    return backupError('INVALID_RECORD', 'preferences.darkMode');
  }
  if (raw.ambientNoiseMode !== undefined && (typeof raw.ambientNoiseMode !== 'string' || !AMBIENT_MODES.has(raw.ambientNoiseMode))) {
    return backupError('INVALID_RECORD', 'preferences.ambientNoiseMode');
  }
  if (raw.finishBellStyle !== undefined && (typeof raw.finishBellStyle !== 'string' || !BELL_STYLES.has(raw.finishBellStyle))) {
    return backupError('INVALID_RECORD', 'preferences.finishBellStyle');
  }
  if (raw.dailyFocusGoalMinutes !== undefined && raw.dailyFocusGoalMinutes !== null) {
    const g = raw.dailyFocusGoalMinutes;
    if (typeof g !== 'number' || !Number.isInteger(g) || g < 0 || g > 720) {
      return backupError('INVALID_RECORD', 'preferences.dailyFocusGoalMinutes');
    }
  }
  return null;
}

function validRawItems(raw: unknown): BackupError | null {
  if (raw === undefined) return null;
  if (!isObj(raw)) return backupError('INVALID_RECORD', 'studyItems');
  for (const [id, entry] of Object.entries(raw)) {
    if (!isObj(entry)) return backupError('INVALID_RECORD', `studyItems.${id}`);
    // Priority allows any string (normalized via taskPriorityFromRaw), rejects explicit null/non-string.
    if (entry.priority !== undefined && typeof entry.priority !== 'string') {
      return backupError('INVALID_RECORD', `studyItems.${id}.priority`);
    }
    if (entry.estimatedMinutes !== undefined) {
      if (typeof entry.estimatedMinutes !== 'number' || !Number.isFinite(entry.estimatedMinutes) || entry.estimatedMinutes < 0) {
        return backupError('INVALID_RECORD', `studyItems.${id}.estimatedMinutes`);
      }
    }
    if (entry.scheduledDate !== undefined && entry.scheduledDate !== null) {
      if (typeof entry.scheduledDate !== 'string' || !isIsoDate(entry.scheduledDate)) {
        return backupError('INVALID_RECORD', `studyItems.${id}.scheduledDate`);
      }
    }
  }
  return null;
}

function validRawSessions(raw: unknown): BackupError | null {
  if (raw === undefined) return null;
  if (!isObj(raw)) return backupError('INVALID_RECORD', 'studySessions');
  for (const [id, entry] of Object.entries(raw)) {
    if (!isObj(entry)) return backupError('INVALID_RECORD', `studySessions.${id}`);
    if (entry.durationMinutes !== undefined) {
      if (typeof entry.durationMinutes !== 'number' || !Number.isFinite(entry.durationMinutes) || entry.durationMinutes < 0) {
        return backupError('INVALID_RECORD', `studySessions.${id}.durationMinutes`);
      }
    }
    if (entry.localDate !== undefined && (typeof entry.localDate !== 'string' || !isIsoDate(entry.localDate))) {
      return backupError('INVALID_RECORD', `studySessions.${id}.localDate`);
    }
  }
  return null;
}

export function parseBackup(text: string): Result<UniversalBackupSnapshot, BackupError> {
  if (text.trim().length === 0) {
    return { ok: false, error: backupError('EMPTY') };
  }
  if (encoder.encode(text).byteLength > MAX_BACKUP_BYTES) {
    return { ok: false, error: backupError('TOO_LARGE') };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: backupError('MALFORMED_JSON') };
  }

  if (!isObj(parsed)) {
    return { ok: false, error: backupError('MALFORMED_JSON') };
  }

  const version = parsed.schemaVersion === undefined ? 3 : parsed.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || !SUPPORTED_VERSIONS.has(version)) {
    const shown = typeof version === 'number' ? version : undefined;
    return { ok: false, error: backupError('UNSUPPORTED_VERSION', 'schemaVersion', shown) };
  }

  const itemErr = validRawItems(parsed.studyItems);
  if (itemErr) return { ok: false, error: itemErr };
  const sessionErr = validRawSessions(parsed.studySessions);
  if (sessionErr) return { ok: false, error: sessionErr };
  const prefErr = validRawPrefs(parsed.preferences);
  if (prefErr) return { ok: false, error: prefErr };

  return { ok: true, value: migrateBackup(parsed, version) };
}
