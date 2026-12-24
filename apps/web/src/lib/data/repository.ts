import { completionKey, emptyBackup, firstRunPreferences, ONCE } from '../domain/model';
import type {
  BackupPreferences, CompletionMap, DayOverride, ErrorCard, GoalEvent, ItemCompletion, MockResult, StudyItem, StudyItemStatus,
  StudyPlan, StudySession, Subject, UniversalBackupSnapshot,
} from '../domain/model';
import { gregorianParts } from '../domain/date/gregorian';
import { requestPersistentStorage } from '../services/persist-request';
import { openDatabase, readActiveSnapshot, writeSnapshot } from './db';
import type { SnapshotKey } from './db';

export type { DeviceRecord, SnapshotKey } from './db';

interface TaskWriteOptions { rollbackOnFailure?: boolean }

export interface Repository {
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
  saveItem(item: StudyItem, options?: TaskWriteOptions): Promise<void>;
  deleteItem(id: string, options?: TaskWriteOptions): Promise<void>;
  toggleCompletion(itemId: string, occurrenceKey: string, completed: boolean, addedMinutes?: number, options?: TaskWriteOptions): Promise<void>;
  restoreCompletion(itemId: string, occurrence: string, status: StudyItemStatus, previous: ItemCompletion | null): Promise<void>;
  moveItem(id: string, targetDate: string | null): Promise<void>;
  saveSubject(subject: Subject): Promise<void>;
  saveGoal(goal: GoalEvent): Promise<void>;
  updateDayCap(localDate: string, cap: number): Promise<void>;
  logSession(session: StudySession): Promise<void>;
  saveErrorCard(card: ErrorCard): Promise<void>;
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
    let commit: () => Promise<void>;
    try {
      snapshot = structuredClone(read());
      commit = () => writeSnapshot(db, key, snapshot);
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
    return createRepository(db, active.key, state, now, onError);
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
): Repository {
  const persistence = createPersistence(db, key, () => state.snapshot, onError);
  let closing: Promise<void> | undefined;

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

  function liveItem(id: string): StudyItem | undefined {
    const item = ownRecord(state.snapshot.studyItems, id);
    return item?.deletedAt == null ? item : undefined;
  }

  return {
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
      return patch({ subjects: { ...subjects, [subject.id]: record } });
    },
    async saveGoal(goal) {
      const updatedAt = now();
      const goals = state.snapshot.goalEvents;
      const createdAt = ownRecord(goals, goal.id)?.createdAt || goal.createdAt || updatedAt;
      const goalEvents = { ...goals, [goal.id]: { ...structuredClone(goal), createdAt, updatedAt } };
      if (goal.isPrimaryCountdown && goal.deletedAt == null) {
        for (const [id, other] of liveEntries(goals)) {
          if (id !== goal.id && other.isPrimaryCountdown) {
            goalEvents[id] = { ...other, isPrimaryCountdown: false, updatedAt };
          }
        }
      }
      return patch({ goalEvents });
    },
    async updateDayCap(localDate, cap) {
      const overrides = state.snapshot.dayOverrides;
      const override = {
        localDate, customCapMinutes: cap, movedTasks: ownRecord(overrides, localDate)?.movedTasks ?? {},
        updatedAt: now(), deletedAt: null,
      };
      return patch({ dayOverrides: { ...overrides, [localDate]: override } });
    },
    async logSession(session) {
      const record = { ...structuredClone(session), updatedAt: now() };
      return patch({ studySessions: { ...state.snapshot.studySessions, [session.id]: record } });
    },
    async saveErrorCard(card) {
      const record = { ...structuredClone(card), updatedAt: now() };
      return patch({ errorCards: { ...state.snapshot.errorCards, [card.id]: record } });
    },
    async saveMockResult(result) {
      const record = { ...structuredClone(result), updatedAt: now() };
      return patch({ mockResults: { ...state.snapshot.mockResults, [result.id]: record } });
    },
    flush: persistence.flush,
    dispose() {
      if (!closing) {
        doc?.removeEventListener('visibilitychange', visibilityChanged);
        win?.removeEventListener('pagehide', forceFlush);
        closing = persistence.dispose().finally(() => db.close());
      }
      return closing;
    },
  };
}
