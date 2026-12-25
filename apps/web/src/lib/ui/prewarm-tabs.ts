export function prewarmTabs<T>(
  tabs: readonly T[],
  load: (tab: T) => Promise<void>,
  gestureActive: () => boolean,
): () => void {
  let cancelled = false;
  let cancelIdle = () => {};

  function next(index: number) {
    if (cancelled || index >= tabs.length) return;
    function run() {
      if (cancelled) return;
      if (gestureActive()) next(index);
      else void load(tabs[index]!).finally(() => next(index + 1));
    }

    if (typeof window.requestIdleCallback === 'function') {
      const idle = window.requestIdleCallback(run);
      cancelIdle = () => window.cancelIdleCallback(idle);
    } else {
      const timeout = window.setTimeout(run, 250);
      cancelIdle = () => window.clearTimeout(timeout);
    }
  }

  next(0);
  return () => {
    cancelled = true;
    cancelIdle();
  };
}
