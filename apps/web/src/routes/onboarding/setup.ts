import { DEFAULT_DEVICE_RECORD, type DeviceRecord } from '../../lib/data/db';

export interface SetupEvidence {
  readFailed: boolean;
  hasDeviceRecord: boolean;
  onboardingDone: boolean;
  isDemo: boolean;
  hasStateSnapshot: boolean;
  hasDemoSnapshot: boolean;
  hasActiveFocus: boolean;
  hasPriorGuidanceDecision: boolean;
  setupInProgressPage: number | null;
}

export type SetupDecision =
  | { kind: 'show'; page: 0 }
  | { kind: 'resume'; page: number }
  | { kind: 'returning' }
  | { kind: 'error' };

export function readSetupEvidence(db: IDBDatabase): Promise<SetupEvidence> {
  return new Promise((resolve) => {
    const fallback: SetupEvidence = {
      readFailed: true,
      hasDeviceRecord: false,
      onboardingDone: false,
      isDemo: false,
      hasStateSnapshot: false,
      hasDemoSnapshot: false,
      hasActiveFocus: false,
      hasPriorGuidanceDecision: false,
      setupInProgressPage: null,
    };
    try {
      const tx = db.transaction('kv', 'readonly');
      const kv = tx.objectStore('kv');
      const result: SetupEvidence = { ...fallback, readFailed: false };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => resolve(fallback);
      tx.onerror = () => resolve(fallback);

      const keysReq = kv.getAllKeys();
      keysReq.onsuccess = () => {
        const keys = new Set((keysReq.result as IDBValidKey[]).map((k) => String(k)));
        result.hasDeviceRecord = keys.has('device');
        result.hasStateSnapshot = keys.has('state');
        result.hasDemoSnapshot = keys.has('demo_state');
        result.hasActiveFocus = keys.has('state:focus') || keys.has('demo_state:focus');
        result.hasPriorGuidanceDecision = keys.has('install:v1')
          || [...keys].some((k) => k.startsWith('tour:v1:'));

        if (result.hasDeviceRecord) {
          const dReq = kv.get('device');
          dReq.onsuccess = () => {
            const dev = dReq.result as Partial<DeviceRecord> | undefined;
            result.onboardingDone = Boolean(dev?.onboardingDone);
            result.isDemo = dev?.activeSnapshot === 'demo_state';
          };
        }
        if (keys.has('setup:v1')) {
          const sReq = kv.get('setup:v1');
          sReq.onsuccess = () => {
            const s = sReq.result as { version?: number; page?: number; inProgress?: boolean } | undefined;
            if (s?.version === 1 && s.inProgress === true && typeof s.page === 'number' && s.page >= 0 && s.page <= 3) {
              result.setupInProgressPage = s.page;
            }
          };
        }
      };
    } catch {
      resolve(fallback);
    }
  });
}

export function completeSetupTransaction(db: IDBDatabase): Promise<DeviceRecord> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    const kv = tx.objectStore('kv');
    let next: DeviceRecord = { ...DEFAULT_DEVICE_RECORD, onboardingDone: true };
    tx.oncomplete = () => resolve(next);
    tx.onabort = () => reject(tx.error ?? new DOMException('Setup exit aborted', 'AbortError'));
    const req = kv.get('device');
    req.onsuccess = () => {
      const current = req.result as Partial<DeviceRecord> | undefined;
      next = { ...DEFAULT_DEVICE_RECORD, ...current, onboardingDone: true };
      kv.put(next, 'device');
      kv.delete('setup:v1');
    };
  });
}

/**
 * Distinguishes a genuinely fresh personal workspace from any existing local
 * install (including persisted empty snapshots, prior tour/install choices,
 * active focus sessions, demo mode, or failed reads).
 */
export function resolveSetupDecision(evidence: SetupEvidence): SetupDecision {
  if (evidence.readFailed) return { kind: 'error' };
  if (evidence.onboardingDone || evidence.isDemo) return { kind: 'returning' };
  if (evidence.hasStateSnapshot || evidence.hasDemoSnapshot) return { kind: 'returning' };
  if (evidence.hasActiveFocus || evidence.hasPriorGuidanceDecision) return { kind: 'returning' };
  if (evidence.setupInProgressPage !== null) {
    return { kind: 'resume', page: Math.max(0, Math.min(3, Math.floor(evidence.setupInProgressPage))) };
  }
  return { kind: 'show', page: 0 };
}
