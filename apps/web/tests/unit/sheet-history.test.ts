import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NavigationState } from '../../src/lib/state/navigation.svelte';
import { createNavigation } from '../../src/lib/state/navigation.svelte';
import { consumeSheetBack, trackSheetBack } from '../../src/lib/ui/sheet-history';

function harness() {
  const entries: { path: string; state: unknown }[] = [{ path: '/today', state: null }];
  let index = 0;
  const popListeners = new Set<(event?: PopStateEvent) => void>();

  const history = {
    get state() { return entries[index]!.state; },
    get length() { return entries.length; },
    pushState(state: unknown, _title: string, url?: string) {
      entries.splice(index + 1, entries.length, { path: url ?? entries[index]!.path, state });
      index = entries.length - 1;
    },
    replaceState(state: unknown, _title: string, url?: string) {
      entries[index] = { path: url ?? entries[index]!.path, state };
    },
    back() {
      if (index === 0) return;
      index -= 1;
      const event = { state: entries[index]!.state } as PopStateEvent;
      for (const listener of popListeners) listener(event);
    },
    forward() {
      if (index >= entries.length - 1) return;
      index += 1;
      const event = { state: entries[index]!.state } as PopStateEvent;
      for (const listener of popListeners) listener(event);
    },
  };

  const port = {
    get pathname() { return entries[index]!.path; },
    get suffix() { return ''; },
    get state() { return entries[index]!.state; },
    pushState: history.pushState,
    replaceState: history.replaceState,
    back: history.back,
    onPopState(listener: (event?: PopStateEvent) => void) {
      popListeners.add(listener);
      return () => { popListeners.delete(listener); };
    },
  };

  vi.stubGlobal('history', history);
  const state: NavigationState = { tab: '/today', overlay: null };
  const changed = vi.fn();
  const controller = createNavigation(state, port);
  const stop = controller.install(changed);
  return { entries, history, state, changed, controller, stop };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('sheet history entries', () => {
  it('closing a sheet on Plan keeps the Plan tab', () => {
    const { history, state, changed, controller } = harness();
    controller.pushTab('/plan');
    const onBack = vi.fn();
    const release = trackSheetBack(onBack);
    expect(history.state).toMatchObject({ tab: '/plan', overlay: null });
    expect(typeof (history.state as Record<string, unknown>).bejonbSheet).toBe('number');

    release();

    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(changed).not.toHaveBeenCalledWith('/today', null, 'back');
    expect(onBack).not.toHaveBeenCalled();
    expect(history.state).toEqual({ tab: '/plan', overlay: null });
  });

  it('browser Back while a sheet is open closes the sheet without changing tabs', () => {
    const { history, state, controller } = harness();
    controller.pushTab('/plan');
    const onBack = vi.fn();
    const release = trackSheetBack(onBack);

    history.back();

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(history.state).toEqual({ tab: '/plan', overlay: null });

    release();
    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(history.state).toEqual({ tab: '/plan', overlay: null });
  });

  it('closes nested sheets one layer at a time and stays on the tab', () => {
    const { history, state, controller } = harness();
    controller.pushTab('/plan');
    const outerBack = vi.fn();
    const innerBack = vi.fn();
    const releaseOuter = trackSheetBack(outerBack);
    const releaseInner = trackSheetBack(innerBack);

    releaseInner();
    expect(innerBack).not.toHaveBeenCalled();
    expect(outerBack).not.toHaveBeenCalled();
    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(typeof (history.state as Record<string, unknown>).bejonbSheet).toBe('number');

    releaseOuter();
    expect(outerBack).not.toHaveBeenCalled();
    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(history.state).toEqual({ tab: '/plan', overlay: null });
  });

  it('lets Back close an overlay while its launching sheet is still animating', () => {
    const { history, state, controller } = harness();
    const release = trackSheetBack(vi.fn());
    controller.openOverlay('focus');

    history.back();
    expect(state).toEqual({ tab: '/today', overlay: null });

    release();
    expect(state).toEqual({ tab: '/today', overlay: null });
    expect(history.state).toEqual({ tab: '/today', overlay: null });
  });

  it('closes an overlay after a sheet detached beneath it', () => {
    const { history, state, controller, changed } = harness();
    controller.pushTab('/plan');
    const release = trackSheetBack(vi.fn());
    controller.openOverlay('focus');
    expect(history.state).toEqual({ tab: '/plan', overlay: 'focus' });
    release();

    controller.closeOverlay();

    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(history.state).toEqual({ tab: '/plan', overlay: null });
    expect(changed).toHaveBeenLastCalledWith('/plan', null, 'back');
  });

  it('ignores Forward into an orphaned closed sheet entry instead of resetting Today', () => {
    const { history, state, controller } = harness();
    controller.pushTab('/plan');
    const release = trackSheetBack(vi.fn());
    release();

    history.forward();

    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(history.state).toEqual({ tab: '/plan', overlay: null });
  });

  it('consumes one popstate event once even when both listeners see it', () => {
    const { history, controller } = harness();
    controller.pushTab('/plan');
    const onBack = vi.fn();
    trackSheetBack(onBack);
    const event = { state: { tab: '/plan', overlay: null } } as PopStateEvent;

    expect(consumeSheetBack(event.state, event)).toBe(true);
    expect(consumeSheetBack(event.state, event)).toBe(true);

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(history.length).toBe(3);
  });
});
