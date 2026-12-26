import { describe, expect, it, vi } from 'vitest';
import type { NavigationState } from '../../src/lib/state/navigation.svelte';

import { createNavigation, tabFromPath } from '../../src/lib/state/navigation.svelte';

function fixture(initialPath = '/', initialState: unknown = null) {
  const entries = [{ path: initialPath, state: initialState }];
  let index = 0;
  let listener: (() => void) | undefined;
  const port = {
    get pathname() { return entries[index]!.path; },
    get state() { return entries[index]!.state; },
    pushState: vi.fn((state: NavigationState, path?: string) => {
      entries.splice(index + 1, entries.length, { path: path ?? entries[index]!.path, state });
      index++;
    }),
    replaceState: vi.fn((state: NavigationState, path?: string) => {
      entries[index] = { path: path ?? entries[index]!.path, state };
    }),
    back: vi.fn(() => {
      if (index > 0) {
        index--;
        listener?.();
      }
    }),
    onPopState: vi.fn((onPop: () => void) => {
      listener = onPop;
      return () => { listener = undefined; };
    }),
  };
  const state: NavigationState = { tab: '/today', overlay: null };
  const changed = vi.fn();
  const controller = createNavigation(state, port);
  const stop = controller.install(changed);

  return { entries, state, port, controller, changed, stop };
}

describe('tab and overlay navigation', () => {
  it.each(['/today', '/calendar', '/plan', '/analytics'])('maps %s to its own tab', (path) => {
    expect(tabFromPath(path)).toBe(path);
  });

  it.each(['/', '/unknown'])('replaces %s with Today without pushing a history entry', (path) => {
    const { state, port, entries } = fixture(path);
    expect(port.pathname).toBe('/today');
    expect(state).toEqual({ tab: '/today', overlay: null });
    expect(entries).toHaveLength(1);
    expect(port.pushState).not.toHaveBeenCalled();
  });

  it('honors a fresh direct link and returns to Today on Back', () => {
    const { state, port, changed } = fixture('/analytics');
    expect(state.tab).toBe('/analytics');
    port.back();
    expect(state).toEqual({ tab: '/today', overlay: null });
    expect(port.pathname).toBe('/today');
    expect(changed).toHaveBeenLastCalledWith('/today', null, 'back');
  });

  it('does not add a new history entry on reload of a known tab', () => {
    const { entries, state, port } = fixture('/plan', { tab: '/plan', overlay: 'settings' });
    expect(entries).toHaveLength(1);
    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(port.state).toEqual(state);
  });

  it('pushes real tab changes and Back skips intermediate tabs in favor of Today', () => {
    const { port, controller, changed } = fixture('/today');
    controller.pushTab('/plan');
    controller.pushTab('/plan');
    controller.pushTab('/calendar');
    expect(port.pushState).toHaveBeenCalledTimes(2);
    expect(changed).toHaveBeenLastCalledWith('/calendar', null, 'tab');
    port.back();
    expect(port.pathname).toBe('/today');
    expect(changed).toHaveBeenLastCalledWith('/today', null, 'back');
  });

  it('pushes Settings on the current URL and Back closes it before changing tabs', () => {
    const { port, controller, state, changed } = fixture('/today');
    controller.pushTab('/plan');
    controller.openOverlay('settings');
    expect(port.pathname).toBe('/plan');
    expect(port.state).toEqual({ tab: '/plan', overlay: 'settings' });
    port.back();
    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(changed).toHaveBeenLastCalledWith('/plan', null, 'back');
    port.back();
    expect(port.pathname).toBe('/today');
  });

  it('replaces one overlay with another and the close action uses the same Back entry', () => {
    const { port, controller, state, entries } = fixture('/today');
    controller.openOverlay('focus');
    controller.openOverlay('story');
    expect(state.overlay).toBe('story');
    expect(entries).toHaveLength(2);
    controller.closeOverlay();
    controller.closeOverlay();
    expect(port.back).toHaveBeenCalledTimes(1);
    expect(state.overlay).toBeNull();
    expect(port.pathname).toBe('/today');
  });

  it('keeps a tab pushed while an overlay Back is still pending', () => {
    const { entries, state, port, controller, changed } = fixture('/today');
    let pendingPop: (() => void) | undefined;
    const syncBack = port.back.getMockImplementation()!;
    port.back.mockImplementation(() => { pendingPop = syncBack; });

    controller.openOverlay('settings');
    controller.closeOverlay();
    controller.pushTab('/plan');
    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(port.pathname).toBe('/plan');

    pendingPop?.();
    expect(state).toEqual({ tab: '/plan', overlay: null });
    expect(port.pathname).toBe('/plan');
    expect(port.state).toEqual({ tab: '/plan', overlay: null });
    expect(changed).toHaveBeenLastCalledWith('/plan', null, 'back');
    expect(entries).toHaveLength(2);
  });

  it('installs one listener and removes it when disposed', () => {
    const { port, controller, state, stop } = fixture('/today');
    controller.install(vi.fn());
    expect(port.onPopState).toHaveBeenCalledTimes(1);
    controller.pushTab('/calendar');
    stop();
    port.back();
    expect(state.tab).toBe('/calendar');
  });
});
