import { openDatabase } from './db';

export type TourSection =
  | 'today'
  | 'calendar'
  | 'plan'
  | 'review'
  | 'analytics'
  | 'focus'
  | 'ai'
  | 'settings'
  | 'editor'
  | 'story';

export interface TourState {
  version: 1;
  stepId: string;
  status: 'in_progress' | 'completed' | 'skipped';
  updatedAt: number;
}

export interface InstallState {
  version: 1;
  suppressed: boolean;
  installed: boolean;
  lastShownAt: number | null;
  nextEligibleDate: string | null;
}

const memoryFallback = new Map<string, unknown>();

async function readKey<T>(key: string, idb?: IDBFactory): Promise<T | null> {
  try {
    const db = await openDatabase(idb ?? globalThis.indexedDB);
    try {
      return await new Promise<T | null>((resolve, reject) => {
        const tx = db.transaction('kv', 'readonly');
        const req = tx.objectStore('kv').get(key);
        req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  } catch {
    return (memoryFallback.get(key) as T | undefined) ?? null;
  }
}

async function writeKey(key: string, value: unknown, idb?: IDBFactory): Promise<boolean> {
  memoryFallback.set(key, value);
  try {
    const db = await openDatabase(idb ?? globalThis.indexedDB);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(value, key);
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
      return true;
    } finally {
      db.close();
    }
  } catch {
    return false;
  }
}

async function deleteKey(key: string, idb?: IDBFactory): Promise<void> {
  memoryFallback.delete(key);
  try {
    const db = await openDatabase(idb ?? globalThis.indexedDB);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').delete(key);
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  } catch {
    // Memory fallback already cleared.
  }
}

function isValidTourState(raw: unknown): raw is TourState {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Partial<TourState>;
  return r.version === 1
    && typeof r.stepId === 'string'
    && (r.status === 'in_progress' || r.status === 'completed' || r.status === 'skipped')
    && typeof r.updatedAt === 'number';
}

export async function readTourState(section: TourSection, idb?: IDBFactory): Promise<TourState | null> {
  const raw = await readKey<unknown>(`tour:v1:${section}`, idb);
  return isValidTourState(raw) ? raw : null;
}

export async function writeTourState(section: TourSection, state: TourState, idb?: IDBFactory): Promise<boolean> {
  return writeKey(`tour:v1:${section}`, state, idb);
}

export async function clearTourState(section: TourSection, idb?: IDBFactory): Promise<void> {
  await deleteKey(`tour:v1:${section}`, idb);
}

export async function readInstallState(idb?: IDBFactory): Promise<InstallState | null> {
  const raw = await readKey<unknown>('install:v1', idb);
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<InstallState>;
  if (r.version !== 1) return null;
  return {
    version: 1,
    suppressed: Boolean(r.suppressed),
    installed: Boolean(r.installed),
    lastShownAt: typeof r.lastShownAt === 'number' ? r.lastShownAt : null,
    nextEligibleDate: typeof r.nextEligibleDate === 'string' ? r.nextEligibleDate : null,
  };
}

export async function writeInstallState(state: InstallState, idb?: IDBFactory): Promise<boolean> {
  return writeKey('install:v1', state, idb);
}

export interface SetupMarker {
  version: 1;
  page: number;
  inProgress: boolean;
  updatedAt: number;
}

export async function readSetupMarker(idb?: IDBFactory): Promise<SetupMarker | null> {
  const raw = await readKey<unknown>('setup:v1', idb);
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<SetupMarker>;
  if (r.version !== 1 || typeof r.page !== 'number' || typeof r.inProgress !== 'boolean' || typeof r.updatedAt !== 'number') {
    return null;
  }
  return { version: 1, page: Math.max(0, Math.min(3, Math.floor(r.page))), inProgress: r.inProgress, updatedAt: r.updatedAt };
}

export async function writeSetupMarker(page: number, inProgress: boolean, idb?: IDBFactory): Promise<boolean> {
  return writeKey('setup:v1', {
    version: 1,
    page: Math.max(0, Math.min(3, Math.floor(page))),
    inProgress,
    updatedAt: Date.now(),
  } satisfies SetupMarker, idb);
}

export async function clearSetupMarker(idb?: IDBFactory): Promise<void> {
  await deleteKey('setup:v1', idb);
}

export async function readTourAutoEnabled(idb?: IDBFactory): Promise<boolean> {
  const raw = await readKey<unknown>('tour-auto:v1', idb);
  return raw === false ? false : true;
}

export async function writeTourAutoEnabled(enabled: boolean, idb?: IDBFactory): Promise<boolean> {
  return writeKey('tour-auto:v1', Boolean(enabled), idb);
}
