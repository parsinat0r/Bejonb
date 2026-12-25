import type { UniversalBackupSnapshot } from '../domain/model';

export type SnapshotKey = 'state' | 'demo_state';

export interface DeviceRecord {
  activeSnapshot: SnapshotKey;
  onboardingDone: boolean;
  installHintSeen: boolean;
  dismissedReminderDate: string | null;
}

export function openDatabase(indexedDB: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('bejonb', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('kv');
      request.result.createObjectStore('attachments', { keyPath: 'name' });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

export function focusKeyFor(key: SnapshotKey): string {
  return `${key}:focus`;
}

export function readActiveSnapshot(db: IDBDatabase): Promise<{
  key: SnapshotKey;
  snapshot: UniversalBackupSnapshot | undefined;
  activeFocus: unknown;
}> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readonly');
    const kv = tx.objectStore('kv');
    let key: SnapshotKey = 'state';
    let snapshot: UniversalBackupSnapshot | undefined;
    let activeFocus: unknown = null;
    tx.onabort = () => reject(tx.error ?? new DOMException('Snapshot read aborted', 'AbortError'));
    tx.oncomplete = () => resolve({ key, snapshot, activeFocus });

    const device = kv.get('device');
    device.onsuccess = () => {
      const record = device.result as DeviceRecord | undefined;
      if (record?.activeSnapshot === 'demo_state') key = 'demo_state';
      const request = kv.get(key);
      request.onsuccess = () => { snapshot = request.result as typeof snapshot; };
      const focusReq = kv.get(focusKeyFor(key));
      focusReq.onsuccess = () => { activeFocus = focusReq.result ?? null; };
    };
  });
}

export function writeSnapshot(
  db: IDBDatabase, key: SnapshotKey, snapshot: UniversalBackupSnapshot, activeFocus?: unknown,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    const kv = tx.objectStore('kv');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new DOMException('Snapshot write aborted', 'AbortError'));
    kv.put(snapshot, key);
    if (activeFocus !== undefined) {
      if (activeFocus === null) kv.delete(focusKeyFor(key));
      else kv.put(activeFocus, focusKeyFor(key));
    }
  });
}

export const DEFAULT_DEVICE_RECORD: DeviceRecord = {
  activeSnapshot: 'state',
  onboardingDone: false,
  installHintSeen: false,
  dismissedReminderDate: null,
};

export function readDeviceRecord(db: IDBDatabase): Promise<DeviceRecord> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readonly');
    const req = tx.objectStore('kv').get('device');
    tx.onabort = () => reject(tx.error ?? new DOMException('Device read aborted', 'AbortError'));
    req.onsuccess = () => resolve({ ...DEFAULT_DEVICE_RECORD, ...(req.result as Partial<DeviceRecord> | undefined) });
  });
}

export function writeDeviceRecord(db: IDBDatabase, record: DeviceRecord): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(record, 'device');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new DOMException('Device write aborted', 'AbortError'));
  });
}

export interface StoredAiConfig {
  provider: 'GEMINI' | 'OPENAI' | 'OPENROUTER' | 'CUSTOM_OPENAI';
  modelId: string;
  customBaseUrl: string;
}

const DEFAULT_STORED_AI_CONFIG: StoredAiConfig = {
  provider: 'GEMINI',
  modelId: 'gemini-2.5-flash',
  customBaseUrl: '',
};

export function readAiConfig(db: IDBDatabase): Promise<StoredAiConfig> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readonly');
    const req = tx.objectStore('kv').get('ai_config');
    tx.onabort = () => reject(tx.error ?? new DOMException('AI config read aborted', 'AbortError'));
    req.onsuccess = () => resolve({ ...DEFAULT_STORED_AI_CONFIG, ...(req.result as Partial<StoredAiConfig> | undefined) });
  });
}

export function writeAiConfig(db: IDBDatabase, config: StoredAiConfig): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put(config, 'ai_config');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new DOMException('AI config write aborted', 'AbortError'));
  });
}
