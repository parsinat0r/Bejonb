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

  return {
    async acquire() {
      if (!api || sentinel || pending) return;
      pending = true;
      try {
        sentinel = await api.request('screen');
      } catch {
        sentinel = null;
      } finally {
        pending = false;
      }
    },
    release() {
      const current = sentinel;
      sentinel = null;
      if (current) void current.release().catch(() => {});
    },
  };
}
