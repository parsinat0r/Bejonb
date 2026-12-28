export function prewarmTabs<T extends string>(
  tabs: readonly T[],
  active: T,
  load: (tab: Exclude<T, '/today'>) => Promise<void>,
  gestureActive: () => boolean,
): () => void {
  const activeIndex = tabs.indexOf(active);
  const order = tabs
    .filter((tab): tab is Exclude<T, '/today'> => tab !== '/today' && tab !== active)
    .sort((a, b) => Math.abs(tabs.indexOf(a) - activeIndex) - Math.abs(tabs.indexOf(b) - activeIndex));

  let cancelled = false;
  let cancelIdle = () => {};

  function next(index: number) {
    if (cancelled || index >= order.length) return;
    function run() {
      if (cancelled) return;
      if (gestureActive()) next(index);
      else void load(order[index]!).finally(() => next(index + 1));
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
