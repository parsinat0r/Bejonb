export interface WakeLockSentinelLike {
  release(): Promise<void>;
}

export interface WakeLockLike {
  request(type: 'screen'): Promise<WakeLockSentinelLike>;
}

export function createWakeLock(wakeLock?: WakeLockLike | null) {
  const api = wakeLock === undefined
    ? (typeof navigator !== 'undefined' ? (navigator as unknown as { wakeLock?: WakeLockLike }).wakeLock : undefined)
    : wakeLock;
  let sentinel: WakeLockSentinelLike | null = null;
  let pending = false;
  let wanted = false;
  let generation = 0;

  return {
    async acquire() {
      if (!api || sentinel || pending) return;
      wanted = true;
      pending = true;
      const token = ++generation;
      try {
        const acquired = await api.request('screen');
        if (!wanted || token !== generation) {
          void acquired.release().catch(() => {});
          return;
        }
        sentinel = acquired;
      } catch {
        sentinel = null;
      } finally {
        pending = false;
      }
    },
    release() {
      wanted = false;
      generation++;
      const current = sentinel;
      sentinel = null;
      if (current) void current.release().catch(() => {});
    },
  };
}
