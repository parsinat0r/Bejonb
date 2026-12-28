import { addDays } from '../domain/date/gregorian';
import {
  createStudyItem,
  emptyBackup,
  firstRunPreferences,
  type IsoDate,
  type UniversalBackupSnapshot,
} from '../domain/model';

export function buildDemoSnapshot(today: IsoDate, now = Date.now()): UniversalBackupSnapshot {
  const snapshot = emptyBackup(now);
  snapshot.preferences = firstRunPreferences();

  snapshot.subjects['demo-bio'] = {
    id: 'demo-bio',
    name: 'زیست‌شناسی',
    colorTokenIndex: 1,
    iconKey: 'book',
    dailyTargetMinutes: 60,
    weeklyTargetMinutes: null,
    sortOrder: 0,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
  snapshot.subjects['demo-math'] = {
    id: 'demo-math',
    name: 'ریاضی',
    colorTokenIndex: 2,
    iconKey: 'calculate',
    dailyTargetMinutes: 45,
    weeklyTargetMinutes: null,
    sortOrder: 1,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  snapshot.studyItems['demo-t1'] = createStudyItem({
    id: 'demo-t1',
    subjectId: 'demo-bio',
    title: 'مرور خلاصه فصل اول',
    estimatedMinutes: 30,
    priority: 'P1',
    scheduledDate: today,
    originalDate: today,
    createdAt: now,
    updatedAt: now,
  });
  snapshot.studyItems['demo-t2'] = createStudyItem({
    id: 'demo-t2',
    subjectId: 'demo-math',
    title: 'حل ۱۰ تمرین تابع',
    estimatedMinutes: 45,
    priority: 'P2',
    scheduledDate: today,
    originalDate: today,
    createdAt: now,
    updatedAt: now,
  });
  snapshot.studyItems['demo-t3'] = createStudyItem({
    id: 'demo-t3',
    subjectId: 'demo-bio',
    title: 'تست‌های فردا',
    estimatedMinutes: 25,
    priority: 'P3',
    scheduledDate: addDays(today, 1),
    originalDate: addDays(today, 1),
    createdAt: now,
    updatedAt: now,
  });

  return snapshot;
}

export function switchDemoSnapshot(
  db: IDBDatabase,
  targetKey: 'state' | 'demo_state',
  today: IsoDate,
  now: number,
): Promise<UniversalBackupSnapshot> {
  const seed = targetKey === 'demo_state' ? buildDemoSnapshot(today, now) : null;
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite');
    const kv = tx.objectStore('kv');
    let resolved: UniversalBackupSnapshot | undefined;
    tx.onabort = () => reject(tx.error ?? new DOMException('Demo switch aborted', 'AbortError'));
    tx.oncomplete = () => resolve(resolved ?? emptyBackup(now));
    const getReq = kv.get(targetKey);
    getReq.onsuccess = () => {
      const existing = getReq.result as UniversalBackupSnapshot | undefined;
      if (existing) {
        resolved = existing;
      } else if (seed) {
        resolved = seed;
        kv.put(resolved, targetKey);
      } else {
        resolved = emptyBackup(now);
      }
      const devReq = kv.get('device');
      devReq.onsuccess = () => {
        const dev = (devReq.result as { onboardingDone?: boolean; installHintSeen?: boolean; dismissedReminderDate?: string | null } | undefined) ?? {};
        kv.put({
          activeSnapshot: targetKey,
          onboardingDone: dev.onboardingDone ?? false,
          installHintSeen: dev.installHintSeen ?? false,
          dismissedReminderDate: dev.dismissedReminderDate ?? null,
        }, 'device');
      };
    };
  });
}
