const KEY_DB_NAME = 'bejonb-ai';
const KEY_STORE = 'keys';
const PROVIDER_KEY = 'provider';

function openKeyDatabase(indexedDB: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(KEY_DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(KEY_STORE);
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

async function withKeyStore<T>(
  indexedDB: IDBFactory,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openKeyDatabase(indexedDB);
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(KEY_STORE, mode);
      const req = run(tx.objectStore(KEY_STORE));
      tx.onabort = () => reject(tx.error ?? new DOMException('Key store aborted', 'AbortError'));
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
  } finally {
    db.close();
  }
}

export async function readApiKey(indexedDB: IDBFactory): Promise<string | null> {
  try {
    const value = await withKeyStore(indexedDB, 'readonly', (s) => s.get(PROVIDER_KEY));
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
  } catch {
    return null;
  }
}

export async function hasApiKey(indexedDB: IDBFactory): Promise<boolean> {
  return (await readApiKey(indexedDB)) !== null;
}

export async function saveApiKey(indexedDB: IDBFactory, rawKey: string): Promise<void> {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    await clearApiKey(indexedDB);
    return;
  }
  await withKeyStore(indexedDB, 'readwrite', (s) => s.put(trimmed, PROVIDER_KEY));
}

export async function clearApiKey(indexedDB: IDBFactory): Promise<void> {
  await withKeyStore(indexedDB, 'readwrite', (s) => s.delete(PROVIDER_KEY));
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
