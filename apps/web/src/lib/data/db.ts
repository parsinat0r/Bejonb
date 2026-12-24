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

export function readActiveSnapshot(db: IDBDatabase): Promise<{
  key: SnapshotKey;
  snapshot: UniversalBackupSnapshot | undefined;
}> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readonly');
    const kv = tx.objectStore('kv');
    let key: SnapshotKey = 'state';
    let snapshot: UniversalBackupSnapshot | undefined;
    tx.onabort = () => reject(tx.error ?? new DOMException('Snapshot read aborted', 'AbortError'));
    tx.oncomplete = () => resolve({ key, snapshot });

    const device = kv.get('device');
    device.onsuccess = () => {
      const record = device.result as DeviceRecord | undefined;
      if (record?.activeSnapshot === 'demo_state') key = 'demo_state';
      const request = kv.get(key);
      request.onsuccess = () => { snapshot = request.result as typeof snapshot; };
    };
  });
}

export function writeSnapshot(
  db: IDBDatabase, key: SnapshotKey, snapshot: UniversalBackupSnapshot,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new DOMException('Snapshot write aborted', 'AbortError'));
    tx.objectStore('kv').put(snapshot, key);
  });
}
