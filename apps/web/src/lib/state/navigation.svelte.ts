import { popGuard } from './pop-guard';

export const tabs = ['/today', '/calendar', '/plan', '/analytics'] as const;
export type Tab = (typeof tabs)[number];
export type Overlay = 'settings' | 'focus' | 'story' | null;
export type NavigationState = { tab: Tab; overlay: Overlay };
type Change = 'initial' | 'tab' | 'overlay' | 'back';
type ChangeListener = (tab: Tab, overlay: Overlay, change: Change) => void;

interface HistoryPort {
  readonly pathname: string;
  readonly suffix?: string;
  readonly state: unknown;
  pushState(state: NavigationState, path?: string): void;
  replaceState(state: NavigationState, path?: string): void;
  back(): void;
  onPopState(listener: (event?: PopStateEvent) => void): () => void;
}

export function tabFromPath(pathname: string): Tab {
  return tabs.includes(pathname as Tab) ? (pathname as Tab) : '/today';
}

const makeState = (tab: Tab, overlay: Overlay = null): NavigationState => ({ tab, overlay });

export function createNavigation(state: NavigationState, port: HistoryPort) {
  let onChange: ChangeListener | undefined;
  let unsubscribe: (() => void) | undefined;
  let closing = false;
  let supersededTab: Tab | null = null;

  function change(tab: Tab, overlay: Overlay, reason: Change) {
    state.tab = tab;
    state.overlay = overlay;
    onChange?.(tab, overlay, reason);
  }

  return {
    install(listener: ChangeListener) {
      if (unsubscribe) return unsubscribe;

      const initialTab = tabFromPath(port.pathname);
      const old = port.state;
      const isExistingTab = (old as NavigationState | null)?.tab === initialTab;
      const initial = makeState(initialTab);
      if (initialTab !== '/today' && !isExistingTab) {
        // A direct link still gets an in-document Today destination for Back.
        const tabUrl = port.pathname + (port.suffix ?? '');
        port.replaceState(makeState('/today'), '/today');
        port.pushState(initial, tabUrl);
      } else {
        port.replaceState(initial, initialTab === port.pathname ? undefined : initialTab);
      }

      onChange = listener;
      const remove = port.onPopState((event) => {
        if (popGuard.fn?.(event, state.overlay !== null)) return;
        closing = false;
        if (supersededTab) {
          // pushTab replaced an overlay entry while its Back was still pending;
          // keep the new tab on the entry that Back just revealed.
          const tab = supersededTab;
          supersededTab = null;
          port.replaceState(makeState(tab), tab);
          change(tab, null, 'back');
          return;
        }
        const tab = state.overlay ? state.tab : '/today';
        if (tab !== port.pathname) port.replaceState(makeState(tab), tab);
        change(tab, null, 'back');
      });
      unsubscribe = () => {
        remove();
        onChange = unsubscribe = undefined;
        closing = false;
        supersededTab = null;
      };
      change(initialTab, null, 'initial');
      return unsubscribe;
    },
    pushTab(tab: Tab) {
      if (tab === state.tab) return;
      const next = makeState(tab);
      if (state.overlay || closing) {
        port.replaceState(next, tab);
        if (closing) supersededTab = tab;
      } else port.pushState(next, tab);
      change(tab, null, 'tab');
    },
    openOverlay(overlay: Exclude<Overlay, null>) {
      if (state.overlay === overlay || closing) return;
      const next = makeState(state.tab, overlay);
      if (state.overlay) port.replaceState(next);
      else port.pushState(next);
      change(state.tab, overlay, 'overlay');
    },
    closeOverlay() {
      if (!state.overlay || closing) return;
      closing = true;
      port.back();
    },
  };
}

export const nav: NavigationState = $state({ tab: '/today', overlay: null });

const history = globalThis.history;
const browserPort = {
  get pathname() { return location.pathname; },
  get suffix() { return location.search + location.hash; },
  get state(): unknown { return history.state; },
  pushState(state: NavigationState, path?: string) { history.pushState(state, '', path); },
  replaceState(state: NavigationState, path?: string) { history.replaceState(state, '', path); },
  back() { history.back(); },
  onPopState(listener: (event?: PopStateEvent) => void) {
    addEventListener('popstate', listener);
    return () => removeEventListener('popstate', listener);
  },
};

const navigation = createNavigation(nav, browserPort);
export const { pushTab, openOverlay, closeOverlay, install: installNavigation } = navigation;
