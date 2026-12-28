export const MAX_BACKUP_BYTES = 16 * 1024 * 1024; // 16 MiB inclusive

export type BackupErrorCode =
  | 'EMPTY'
  | 'TOO_LARGE'
  | 'MALFORMED_JSON'
  | 'UNSUPPORTED_VERSION'
  | 'INVALID_RECORD';

export interface BackupError {
  code: BackupErrorCode;
  message: string;
  field?: string;
}

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export const BACKUP_ERROR_MESSAGES: Record<BackupErrorCode, string> = {
  EMPTY: 'فایل پشتیبان خالیه.',
  TOO_LARGE: 'حجم فایل پشتیبان بیشتر از حد مجازه.',
  MALFORMED_JSON: 'فایل پشتیبان معتبر نیست.',
  UNSUPPORTED_VERSION: 'نسخه فایل پشتیبان پشتیبانی نمی‌شه.',
  INVALID_RECORD: 'یکی از رکوردهای فایل پشتیبان نامعتبره.',
};

export function backupError(code: BackupErrorCode, field?: string, version?: number): BackupError {
  const message = code === 'UNSUPPORTED_VERSION' && version !== undefined
    ? `نسخه فایل پشتیبان (${version}) پشتیبانی نمی‌شه.`
    : BACKUP_ERROR_MESSAGES[code];
  return field ? { code, message, field } : { code, message };
}

export interface BackupCounts {
  tasks: number;
  groups: number;
  sessions: number;
  cards: number;
  addedTasks: number;
  updatedTasks: number;
}
