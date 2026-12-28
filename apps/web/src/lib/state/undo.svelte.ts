export interface UndoEntry {
  label: string;
  jobs: (() => Promise<void>)[];
  onExpire?: () => void | Promise<void>;
  coalesce?: boolean;
}

type UndoOptions = { coalesce?: boolean };

const UNDO_MS = 6000;

export function createUndoQueue() {
  let entries = $state.raw<UndoEntry[]>([]);
  let busy = $state(false);
  let modalDepth = $state(0);
  let paused = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function expire(entry: UndoEntry) {
    try { await entry.onExpire?.(); } catch { /* Cleanup cannot restore an expired entry. */ }
  }

  function arm() {
    clearTimeout(timer);
    const head = entries[0];
    if (head && !paused && !busy && modalDepth === 0) timer = setTimeout(() => dismiss(head), UNDO_MS);
  }

  function dismiss(entry: UndoEntry) {
    if (entry !== entries[0] || busy) return;
    entries = entries.slice(1);
    void expire(entry);
    arm();
  }

  return {
    get current() { return entries[0]; },
    get busy() { return busy; },
    get modalOpen() { return modalDepth > 0; },
    enterModal() {
      modalDepth += 1;
      arm();
    },
    leaveModal() {
      if (modalDepth > 0) modalDepth -= 1;
      arm();
    },
    push(label: string, undo: () => Promise<void>, onExpire?: UndoEntry['onExpire'], options?: UndoOptions) {
      const last = entries.at(-1);
      const head = entries[0];
      if (last?.label === label && last.coalesce !== false && options?.coalesce !== false
          && !last.onExpire && !onExpire && (!busy || last !== head)) {
        const merged = { label, jobs: [undo, ...last.jobs] };
        entries = [...entries.slice(0, -1), merged];
        if (last === head) arm();
      } else {
        const next = [...entries, { label, jobs: [undo], onExpire, coalesce: options?.coalesce }];
        // Android keeps the current message and evicts the oldest waiting one.
        const evicted = next.length > 3 ? next.splice(1, 1)[0] : undefined;
        entries = next;
        if (evicted) void expire(evicted);
        if (!head) arm();
      }
    },
    async run(entry: UndoEntry) {
      if (entry !== entries[0] || busy) return;
      busy = true;
      arm();
      try {
        while (entry.jobs.length) {
          await entry.jobs[0]!();
          entry.jobs.shift();
        }
        if (entries[0] === entry) entries = entries.slice(1);
      } finally {
        if (entries[0] !== entry && entry.jobs.length) void expire(entry);
        busy = false;
        arm();
      }
    },
    dismiss,
    setPaused(next: boolean) {
      if (next === paused) return;
      paused = next;
      arm();
    },
    dispose() {
      clearTimeout(timer);
      const expired = busy ? entries.slice(1) : entries;
      entries = [];
      for (const entry of expired) void expire(entry);
    },
  };
}

export const undoQueue = createUndoQueue();

export function pushUndo(
  labelFa: string, undo: () => Promise<void>, onExpire?: UndoEntry['onExpire'], options?: UndoOptions,
): void {
  undoQueue.push(labelFa, undo, onExpire, options);
}
