import { completionKey, emptyBackup, firstRunPreferences, ONCE } from '../domain/model';
import type {
  BackupPreferences, CompletionMap, DayOverride, ErrorCard, GoalEvent, ItemCompletion, MockResult, StudyItem, StudyItemStatus,
  StudyPlan, StudySession, Subject, UniversalBackupSnapshot,
} from '../domain/model';
import { gregorianParts } from '../domain/date/gregorian';
import { recordedMinutes, sessionIdFor, type FocusRecord } from '../domain/engine/focus-timer';
import { reviewCard } from '../domain/engine/sm2';
import type { ReviewRating } from '../domain/model';
import { mergeStoredPreferences, type PreferenceChange } from '../settings/preferences';
import { requestPersistentStorage } from '../services/persist-request';
import { openDatabase, readActiveSnapshot, readDeviceRecord, writeDeviceRecord, writeSnapshot } from './db';
import type { DeviceRecord, SnapshotKey } from './db';

export type { DeviceRecord, SnapshotKey } from './db';

interface TaskWriteOptions { rollbackOnFailure?: boolean }

type TaskRecords = Pick<UniversalBackupSnapshot, 'studyItems' | 'itemCompletions' | 'studyPlans' | 'dayOverrides'>;
type RecordChanges<T> = Record<string, T | null>;
interface TaskChanges {
  studyItems?: RecordChanges<StudyItem>;
  itemCompletions?: RecordChanges<ItemCompletion>;
}

export interface FocusCommitOptions {
  nextFocus: FocusRecord | null;
  logWork: boolean;
  subject?: string;
}

export interface Repository {
  transaction(update: (records: Readonly<TaskRecords>) => TaskChanges): Promise<() => Promise<void>>;
  activeFocus(): unknown;
  setActiveFocus(record: FocusRecord | null): Promise<void>;
  commitFocus(settled: FocusRecord, options: FocusCommitOptions): Promise<boolean>;
  subjects(): Subject[];
  items(): StudyItem[];
  completions(): CompletionMap;
  goalEvents(): GoalEvent[];
  activePlan(): StudyPlan | null;
  dayOverrides(): Record<string, DayOverride>;
  sessions(): StudySession[];
  errorCards(): ErrorCard[];
  mocks(): MockResult[];
  preferences(): BackupPreferences;
  updatePreference(change: PreferenceChange): Promise<void>;
  exportSnapshot(): UniversalBackupSnapshot;
  replaceSnapshot(snapshot: UniversalBackupSnapshot): Promise<void>;
  isDemoMode(): boolean;
  setDemoMode(enabled: boolean, today: string): Promise<void>;
  device(): Promise<DeviceRecord>;
  updateDevice(patch: Partial<DeviceRecord>): Promise<DeviceRecord>;
  saveItem(item: StudyItem, options?: TaskWriteOptions): Promise<void>;
  deleteItem(id: string, options?: TaskWriteOptions): Promise<void>;
  toggleCompletion(itemId: string, occurrenceKey: string, completed: boolean, addedMinutes?: number, options?: TaskWriteOptions): Promise<void>;
  restoreCompletion(itemId: string, occurrence: string, status: StudyItemStatus, previous: ItemCompletion | null): Promise<void>;
  moveItem(id: string, targetDate: string | null): Promise<void>;
  saveSubject(subject: Subject): Promise<void>;
  saveGoal(goal: GoalEvent): Promise<void>;
  updateDayCap(localDate: string, cap: number | null): Promise<void>;
  logSession(session: StudySession): Promise<void>;
  saveErrorCard(card: ErrorCard): Promise<void>;
  reviewErrorCard(cardId: string, rating: ReviewRating, today: string): Promise<ErrorCard | null>;
  saveMockResult(result: MockResult): Promise<void>;
  flush(): Promise<void>;
  dispose(): Promise<void>;
}

export interface SnapshotPersistence {
  readonly key: SnapshotKey;
  flush(): Promise<void>;
  markDirty(): Promise<void>;
  dispose(): Promise<void>;
}

interface PendingWrite {
  promise: Promise<void>;
  resolve(): void;
  reject(error: unknown): void;
}

function pendingWrite(): PendingWrite {
  let complete!: () => void;
  let fail!: (error: unknown) => void;
  const promise = new Promise<void>((resolve, reject) => {
    complete = resolve;
    fail = reject;
  });
  return { promise, resolve: complete, reject: fail };
}

export function createPersistence(
  db: IDBDatabase,
  key: SnapshotKey,
  read: () => UniversalBackupSnapshot,
  onError?: (error: unknown) => void,
  readFocus?: () => unknown,
): SnapshotPersistence {
  let dirty = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let waiting: PendingWrite | undefined;
  let tail = Promise.resolve();
  let closing: Promise<void> | undefined;
  let persistentStorageRequested = false;

  function flush(): Promise<void> {
    clearTimeout(timer);
    timer = undefined;
    if (!dirty) return tail;

    dirty = false;
    const batch = waiting;
    waiting = undefined;

    let snapshot: UniversalBackupSnapshot;
    let activeFocus: unknown;
    let commit: () => Promise<void>;
    try {
      snapshot = structuredClone(read());
      activeFocus = readFocus ? structuredClone(readFocus()) : undefined;
      commit = () => writeSnapshot(db, key, snapshot, activeFocus);
    } catch (error) {
      commit = () => Promise.reject(error);
    }

    const write = tail.catch(() => {}).then(commit);
    tail = write;
    void write.then(() => {
      batch?.resolve();
      if (!persistentStorageRequested) {
        persistentStorageRequested = true;
        void requestPersistentStorage();
      }
    }, (error: unknown) => {
      // Retain the latest draft for retry unless a newer flush already captured it.
      if (tail === write) dirty = true;
      batch?.reject(error);
      onError?.(error);
    });
    return write;
  }

  return {
    key,
    flush: () => closing ?? flush(),
    markDirty() {
      if (closing) return Promise.reject(new Error('Snapshot persistence is disposed'));
      dirty = true;
      waiting ??= pendingWrite();
      clearTimeout(timer);
      timer = setTimeout(() => { void flush().catch(() => {}); }, 150);
      return waiting.promise;
    },
    dispose() {
      closing ??= flush();
      return closing;
    },
  };
}

interface SnapshotState {
  snapshot: UniversalBackupSnapshot;
}

export interface RepositoryOptions {
  indexedDB?: IDBFactory;
  now?: () => number;
  onError?: (error: unknown) => void;
  createState?: (snapshot: UniversalBackupSnapshot) => SnapshotState;
}

function liveEntries<T extends { deletedAt: number | null }>(records: Record<string, T>) {
  return Object.entries(records).filter(([, record]) => record.deletedAt == null);
}

function liveValues<T extends { deletedAt: number | null }>(records: Record<string, T>): T[] {
  return structuredClone(liveEntries(records).map(([, record]) => record));
}

function ownRecord<T>(records: Record<string, T>, id: string): T | undefined {
  return Object.hasOwn(records, id) ? records[id] : undefined;
}

function applyRecords<T>(current: Record<string, T>, changes?: RecordChanges<T>): Record<string, T> {
  if (!changes) return current;
  const next = { ...current };
  for (const [key, record] of Object.entries(changes)) {
    if (record === null) delete next[key];
    else Object.defineProperty(next, key, { value: record, enumerable: true, writable: true, configurable: true });
  }
  return next;
}

function previousRecords<T>(current: Record<string, T>, changes: RecordChanges<T> = {}): RecordChanges<T> {
  return Object.fromEntries(Object.keys(changes).map((id) => [id, ownRecord(current, id) ?? null]));
}

function matchesRecords<T>(current: Record<string, T>, changes: RecordChanges<T> = {}): boolean {
  return Object.entries(changes).every(([key, record]) => (ownRecord(current, key) ?? null) === record);
}

function rollbackChanges<T>(
  latest: Record<string, T>, changes: RecordChanges<T> | undefined, inverse: RecordChanges<T>,
): Record<string, T> {
  if (!changes) return latest;
  return applyRecords(latest, Object.fromEntries(Object.entries(inverse).filter(([id]) =>
    (ownRecord(latest, id) ?? null) === changes[id])));
}

function studyOrder<T extends { sortOrder: number; createdAt: number }>(left: T, right: T): number {
  return left.sortOrder - right.sortOrder || left.createdAt - right.createdAt;
}

// Tabs write full snapshots independently in v1. The last committed snapshot wins.
export async function openRepository({
  indexedDB = globalThis.indexedDB,
  now = Date.now,
  onError,
  createState = (snapshot) => ({ snapshot }),
}: RepositoryOptions = {}): Promise<Repository> {
  const db = await openDatabase(indexedDB);
  try {
    const active = await readActiveSnapshot(db);
    const initial = active.snapshot ?? emptyBackup(now());
    const state = createState({ ...initial, preferences: initial.preferences ?? firstRunPreferences() });
    return createRepository(db, active.key, state, now, onError, active.activeFocus);
  } catch (error) {
    db.close();
    throw error;
  }
}

function createRepository(
  db: IDBDatabase,
  key: SnapshotKey,
  state: SnapshotState,
  now: () => number,
  onError?: (error: unknown) => void,
  initialFocus: unknown = null,
): Repository {
  let focusRecord: unknown = initialFocus ?? null;
  const persistence = createPersistence(db, key, () => state.snapshot, onError, () => focusRecord);
  let closing: Promise<void> | undefined;

  let taskTail = Promise.resolve();

  const doc = globalThis.document;
  const win = globalThis.window;
  const forceFlush = () => { void persistence.flush().catch(() => {}); };
  const visibilityChanged = () => {
    if (doc.visibilityState === 'hidden') forceFlush();
  };
  doc?.addEventListener('visibilitychange', visibilityChanged);
  win?.addEventListener('pagehide', forceFlush);

  function patch(changes: Partial<UniversalBackupSnapshot>): Promise<void> {
    if (closing) return Promise.reject(new Error('Repository is disposed'));
    state.snapshot = { ...state.snapshot, ...changes };
    return persistence.markDirty();
  }

  async function patchTask(
    changes: Pick<Partial<UniversalBackupSnapshot>, 'studyItems' | 'itemCompletions'>,
    itemId: string,
    key: string | null,
    options?: TaskWriteOptions,
  ): Promise<void> {
    const before = state.snapshot;
    try {
      await patch(changes);
    } catch (error) {
      if (options?.rollbackOnFailure) {
        const current = state.snapshot;
        state.snapshot = {
          ...current,
          studyItems: rollbackRecord(current.studyItems, changes.studyItems, before.studyItems, itemId),
          itemCompletions: key
            ? rollbackRecord(current.itemCompletions, changes.itemCompletions, before.itemCompletions, key)
            : current.itemCompletions,
        };
      }
      throw error;
    }
  }

  function rollbackRecord<T>(
    current: Record<string, T>, attempted: Record<string, T> | undefined, previous: Record<string, T>, key: string,
  ): Record<string, T> {
    if (!attempted || current[key] !== attempted[key]) return current;
    const restored = { ...current };
    const before = ownRecord(previous, key);
    if (before === undefined) delete restored[key];
    else restored[key] = before;
    return restored;
  }

  function transaction(update: (records: Readonly<TaskRecords>) => TaskChanges): ReturnType<Repository['transaction']> {
    if (closing) return Promise.reject(new Error('Repository is disposed'));
    const write = taskTail.then(async () => {
      const current = state.snapshot;
      const changes = update(current);
      const inverse = {
        studyItems: previousRecords(current.studyItems, changes.studyItems),
        itemCompletions: previousRecords(current.itemCompletions, changes.itemCompletions),
      };
      if (!Object.keys(inverse.studyItems).length && !Object.keys(inverse.itemCompletions).length) return async () => {};

      state.snapshot = {
        ...current,
        studyItems: applyRecords(current.studyItems, changes.studyItems),
        itemCompletions: applyRecords(current.itemCompletions, changes.itemCompletions),
      };
      const pending = persistence.markDirty();
      void persistence.flush().catch(() => {});
      try {
        await pending;
      } catch (error) {
        const latest = state.snapshot;
        // A legacy writer may have updated a different record while IndexedDB was flushing.
        state.snapshot = {
          ...latest,
          studyItems: rollbackChanges(latest.studyItems, changes.studyItems, inverse.studyItems),
          itemCompletions: rollbackChanges(latest.itemCompletions, changes.itemCompletions, inverse.itemCompletions),
        };
        throw error;
      }

      return async () => {
        await transaction((latest) => {
          if (!matchesRecords(latest.studyItems, changes.studyItems)
              || !matchesRecords(latest.itemCompletions, changes.itemCompletions)) {
            throw new Error('Task records have changed since the command');
          }
          return inverse;
        });
      };
    });
    taskTail = write.then(() => {}, () => {});
    return write;
  }

  function liveItem(id: string): StudyItem | undefined {
    const item = ownRecord(state.snapshot.studyItems, id);
    return item?.deletedAt == null ? item : undefined;
  }

  return {
    transaction,
    activeFocus: () => structuredClone(focusRecord),
    async setActiveFocus(record) {
      const previous = focusRecord;
      focusRecord = record === null ? null : structuredClone(record);
      try {
        const pending = persistence.markDirty();
        void persistence.flush().catch(() => {});
        await pending;
      } catch (error) {
        focusRecord = previous;
        throw error;
      }
    },
    async commitFocus(settled, options) {
      if (closing) throw new Error('Repository is disposed');
      const prevFocus = focusRecord;
      const prevSnapshot = state.snapshot;
      let logged = false;

      let nextSnapshot = prevSnapshot;
      if (options.logWork && settled.phase === 'WORK') {
        const logId = sessionIdFor(settled);
        if (!ownRecord(prevSnapshot.studySessions, logId)) {
          logged = true;
          const updatedAt = now();
          const minutes = recordedMinutes(settled);
          const session: StudySession = {
            id: logId,
            taskId: null,
            subject: options.subject ?? 'عمومی',
            localDate: settled.localDate,
            durationMinutes: minutes,
            startedAt: settled.startedAt,
            endedAt: settled.finishedAt ?? updatedAt,
            updatedAt,
            deletedAt: null,
            itemId: settled.itemId,
          };
          let itemCompletions = prevSnapshot.itemCompletions;
          if (settled.itemId !== null && settled.occurrenceKey !== null) {
            const compKey = `${settled.itemId}|${settled.occurrenceKey}`;
            const previousComp = ownRecord(itemCompletions, compKey);
            const nextMinutes = (previousComp?.actualMinutes ?? 0) + minutes;
            itemCompletions = {
              ...itemCompletions,
              [compKey]: {
                itemId: settled.itemId,
                occurrenceDate: settled.occurrenceKey,
                done: previousComp?.done ?? false,
                actualMinutes: nextMinutes,
                completedAt: previousComp?.completedAt ?? null,
                updatedAt,
                deletedAt: null,
              },
            };
          }
          nextSnapshot = {
            ...prevSnapshot,
            studySessions: { ...prevSnapshot.studySessions, [logId]: session },
            itemCompletions,
          };
        }
      }

      focusRecord = options.nextFocus === null ? null : structuredClone(options.nextFocus);
      state.snapshot = nextSnapshot;
      try {
        const pending = persistence.markDirty();
        void persistence.flush().catch(() => {});
        await pending;
        return logged;
      } catch (error) {
        focusRecord = prevFocus;
        state.snapshot = prevSnapshot;
        throw error;
      }
    },
    subjects: () => liveValues(state.snapshot.subjects).sort(studyOrder),
    items: () => liveValues(state.snapshot.studyItems).sort(studyOrder),
    completions: () => structuredClone(Object.fromEntries(liveEntries(state.snapshot.itemCompletions))),
    goalEvents: () => liveValues(state.snapshot.goalEvents).sort((a, b) => a.targetDate.localeCompare(b.targetDate)),
    activePlan: () => structuredClone(
      Object.values(state.snapshot.studyPlans).find((plan) => plan.deletedAt == null && plan.isActive) ?? null,
    ),
    dayOverrides: () => structuredClone(Object.fromEntries(liveEntries(state.snapshot.dayOverrides))),
    sessions: () => liveValues(state.snapshot.studySessions).sort((a, b) => b.startedAt - a.startedAt),
    errorCards: () => liveValues(state.snapshot.errorCards)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || b.updatedAt - a.updatedAt),
    mocks: () => liveValues(state.snapshot.mockResults).sort((a, b) => a.localDate.localeCompare(b.localDate)),
    preferences: () => structuredClone(state.snapshot.preferences ?? firstRunPreferences()),
    exportSnapshot: () => structuredClone(state.snapshot),
    async replaceSnapshot(snapshot) {
      if (closing) throw new Error('Repository is disposed');
      const previous = state.snapshot;
      state.snapshot = structuredClone(snapshot);
      try {
        const pending = persistence.markDirty();
        void persistence.flush().catch(() => {});
        await pending;
      } catch (error) {
        state.snapshot = previous;
        throw error;
      }
    },
    isDemoMode: () => key === 'demo_state',
    async device() {
      return readDeviceRecord(db);
    },
    async updateDevice(patch) {
      const current = await readDeviceRecord(db);
      const next = { ...current, ...patch };
      await writeDeviceRecord(db, next);
      return next;
    },
    async setDemoMode(enabled, today) {
      if (closing) throw new Error('Repository is disposed');
      const targetKey: SnapshotKey = enabled ? 'demo_state' : 'state';
      if (targetKey === key) return;
      await persistence.flush();
      const { switchDemoSnapshot } = await import('../demo/seed');
      const targetSnapshot = await switchDemoSnapshot(db, targetKey, today, now());
      key = targetKey;
      state.snapshot = { ...targetSnapshot, preferences: targetSnapshot.preferences ?? firstRunPreferences() };
    },
    async updatePreference(change) {
      if (closing) throw new Error('Repository is disposed');
      const current = state.snapshot.preferences ?? firstRunPreferences();
      const nextPrefs = mergeStoredPreferences(current, change);
      if (JSON.stringify(current[change.key]) === JSON.stringify(nextPrefs[change.key])) return;
      const previousValue = structuredClone(current[change.key]);
      state.snapshot = { ...state.snapshot, preferences: nextPrefs };
      try {
        const pending = persistence.markDirty();
        void persistence.flush().catch(() => {});
        await pending;
      } catch (error) {
        const latest = state.snapshot.preferences ?? firstRunPreferences();
        state.snapshot = {
          ...state.snapshot,
          preferences: { ...latest, [change.key]: previousValue },
        };
        throw error;
      }
    },

    async saveItem(item, options) {
      const updatedAt = now();
      const items = state.snapshot.studyItems;
      const createdAt = ownRecord(items, item.id)?.createdAt || item.createdAt || updatedAt;
      const record = { ...structuredClone(item), createdAt, updatedAt };
      return patchTask({ studyItems: { ...items, [item.id]: record } }, item.id, null, options);
    },
    async deleteItem(id, options) {
      const item = liveItem(id);
      if (!item) return;
      const updatedAt = now();
      return patchTask({ studyItems: { ...state.snapshot.studyItems, [id]: { ...item, deletedAt: updatedAt, updatedAt } } }, id, null, options);
    },
    async toggleCompletion(itemId, occurrenceKey, completed, addedMinutes = 0, options) {
      const item = liveItem(itemId);
      if (!item) return;
      const recurring = item.recurrence !== null && item.recurrence.type !== 'NONE';
      if (recurring) gregorianParts(occurrenceKey);
      const key = completionKey(itemId, recurring, occurrenceKey);
      const previous = ownRecord(state.snapshot.itemCompletions, key);
      const updatedAt = now();
      const minutes = (previous?.actualMinutes ?? 0) + addedMinutes;
      const itemCompletions = {
        ...state.snapshot.itemCompletions,
        [key]: {
          itemId, occurrenceDate: recurring ? occurrenceKey : ONCE, done: completed,
          actualMinutes: minutes > 0 ? minutes : null,
          completedAt: completed ? previous?.completedAt ?? updatedAt : null,
          updatedAt, deletedAt: null,
        },
      };
      if (recurring) return patchTask({ itemCompletions }, itemId, key, options);
      const status = completed ? 'DONE' : 'TODO';
      return patchTask({
        itemCompletions,
        studyItems: { ...state.snapshot.studyItems, [itemId]: { ...item, status, updatedAt } },
      }, itemId, key, options);
    },
    async restoreCompletion(itemId, occurrence, status, previous) {
      const item = liveItem(itemId);
      if (!item) return;
      const key = `${itemId}|${occurrence}`;
      const current = ownRecord(state.snapshot.itemCompletions, key);
      const updatedAt = now();
      const actualMinutes = current?.actualMinutes ?? previous?.actualMinutes ?? null;
      const itemCompletions = {
        ...state.snapshot.itemCompletions,
        [key]: {
          itemId, occurrenceDate: occurrence, done: previous?.done ?? false,
          actualMinutes, completedAt: previous?.completedAt ?? null, updatedAt,
          deletedAt: previous || actualMinutes !== null ? null : updatedAt,
        },
      };
      return patchTask({
        itemCompletions,
        ...(occurrence === ONCE
          ? { studyItems: { ...state.snapshot.studyItems, [itemId]: { ...item, status, updatedAt } } }
          : {}),
      }, itemId, key, { rollbackOnFailure: true });
    },
    async moveItem(id, scheduledDate) {
      const item = liveItem(id);
      if (!item) return;
      const moved = { ...item, originalDate: item.originalDate ?? item.scheduledDate, scheduledDate, updatedAt: now() };
      return patch({ studyItems: { ...state.snapshot.studyItems, [id]: moved } });
    },
    async saveSubject(subject) {
      const updatedAt = now();
      const subjects = state.snapshot.subjects;
      const createdAt = ownRecord(subjects, subject.id)?.createdAt || subject.createdAt || updatedAt;
      const record = { ...structuredClone(subject), createdAt, updatedAt };
      try {
        await patch({ subjects: { ...subjects, [subject.id]: record } });
      } catch (error) {
        const current = state.snapshot;
        state.snapshot = {
          ...current, subjects: rollbackRecord(current.subjects, { [subject.id]: record }, subjects, subject.id),
        };
        throw error;
      }
    },
    async saveGoal(goal) {
      const updatedAt = now();
      const goals = state.snapshot.goalEvents;
      const createdAt = ownRecord(goals, goal.id)?.createdAt || goal.createdAt || updatedAt;
      const changes = { [goal.id]: { ...structuredClone(goal), createdAt, updatedAt } };
      if (goal.isPrimaryCountdown && goal.deletedAt == null) {
        for (const [id, other] of liveEntries(goals)) {
          if (id !== goal.id && other.isPrimaryCountdown) {
            changes[id] = { ...other, isPrimaryCountdown: false, updatedAt };
          }
        }
      }
      try {
        await patch({ goalEvents: applyRecords(goals, changes) });
      } catch (error) {
        const current = state.snapshot;
        state.snapshot = {
          ...current, goalEvents: rollbackChanges(current.goalEvents, changes, previousRecords(goals, changes)),
        };
        throw error;
      }
    },
    async updateDayCap(localDate, cap) {
      gregorianParts(localDate);
      if (cap !== null && (!Number.isSafeInteger(cap) || cap < 0)) throw new RangeError('Invalid day cap');
      const overrides = state.snapshot.dayOverrides;
      const previous = ownRecord(overrides, localDate);
      const changes = { [localDate]: {
        localDate, customCapMinutes: cap, movedTasks: previous?.deletedAt == null ? previous?.movedTasks ?? {} : {},
        updatedAt: now(), deletedAt: null,
      } };
      try {
        await patch({ dayOverrides: applyRecords(overrides, changes) });
      } catch (error) {
        const current = state.snapshot;
        state.snapshot = {
          ...current, dayOverrides: rollbackChanges(current.dayOverrides, changes, previousRecords(overrides, changes)),
        };
        throw error;
      }
    },
    async logSession(session) {
      const record = { ...structuredClone(session), updatedAt: now() };
      return patch({ studySessions: { ...state.snapshot.studySessions, [session.id]: record } });
    },
    async saveErrorCard(card) {
      const record = { ...structuredClone(card), updatedAt: now() };
      return patch({ errorCards: { ...state.snapshot.errorCards, [card.id]: record } });
    },
    async reviewErrorCard(cardId, rating, today) {
      const existing = ownRecord(state.snapshot.errorCards, cardId);
      if (!existing || existing.deletedAt != null) return null;
      const updated = reviewCard(existing, rating, today, now());
      const prev = state.snapshot.errorCards;
      try {
        await patch({ errorCards: { ...prev, [cardId]: updated } });
        return updated;
      } catch (error) {
        const current = state.snapshot;
        state.snapshot = { ...current, errorCards: rollbackRecord(current.errorCards, { [cardId]: updated }, prev, cardId) };
        throw error;
      }
    },
    async saveMockResult(result) {
      if (!result.title.trim()) throw new RangeError('Mock result title must not be blank');
      gregorianParts(result.localDate);
      if (!Number.isFinite(result.scorePercent) || result.scorePercent < 0 || result.scorePercent > 100) {
        throw new RangeError('Mock result scorePercent must be between 0 and 100');
      }
      const record = { ...structuredClone(result), title: result.title.trim(), updatedAt: now() };
      return patch({ mockResults: { ...state.snapshot.mockResults, [result.id]: record } });
    },
    flush: persistence.flush,
    dispose() {
      if (!closing) {
        doc?.removeEventListener('visibilitychange', visibilityChanged);
        win?.removeEventListener('pagehide', forceFlush);
        closing = taskTail.then(() => persistence.dispose()).finally(() => db.close());
      }
      return closing;
    },
  };
}
