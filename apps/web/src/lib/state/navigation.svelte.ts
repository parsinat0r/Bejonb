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
  onPopState(listener: () => void): () => void;
}

export function tabFromPath(pathname: string): Tab {
  return tabs.find((tab) => tab === pathname) ?? '/today';
}

export function createNavigation(state: NavigationState, port: HistoryPort) {
  let onChange: ChangeListener | undefined;
  let unsubscribe: (() => void) | undefined;
  let closing = false;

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
      const isExistingTab = old !== null && typeof old === 'object' &&
        'tab' in old && old.tab === initialTab;
      const initial = { tab: initialTab, overlay: null };
      if (initialTab !== '/today' && !isExistingTab) {
        // A direct link still gets an in-document Today destination for Back.
        const tabUrl = port.pathname + (port.suffix ?? '');
        port.replaceState({ tab: '/today', overlay: null }, '/today');
        port.pushState(initial, tabUrl);
      } else {
        port.replaceState(initial, initialTab === port.pathname ? undefined : initialTab);
      }

      onChange = listener;
      const remove = port.onPopState(() => {
        closing = false;
        const tab = state.overlay ? state.tab : '/today';
        if (tab !== port.pathname) port.replaceState({ tab, overlay: null }, tab);
        change(tab, null, 'back');
      });
      unsubscribe = () => {
        remove();
        onChange = undefined;
        unsubscribe = undefined;
        closing = false;
      };
      change(initialTab, null, 'initial');
      return unsubscribe;
    },
    pushTab(tab: Tab) {
      if (tab === state.tab) return;
      const next = { tab, overlay: null };
      if (state.overlay) port.replaceState(next, tab);
      else port.pushState(next, tab);
      change(tab, null, 'tab');
    },
    openOverlay(overlay: Exclude<Overlay, null>) {
      if (state.overlay === overlay || closing) return;
      const next = { tab: state.tab, overlay };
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

const browserPort = {
  get pathname() { return window.location.pathname; },
  get suffix() { return window.location.search + window.location.hash; },
  get state(): unknown { return window.history.state; },
  pushState(state: NavigationState, path?: string) { window.history.pushState(state, '', path); },
  replaceState(state: NavigationState, path?: string) { window.history.replaceState(state, '', path); },
  back() { window.history.back(); },
  onPopState(listener: () => void) {
    window.addEventListener('popstate', listener);
    return () => window.removeEventListener('popstate', listener);
  },
};

const navigation = createNavigation(nav, browserPort);
export const { pushTab, openOverlay, closeOverlay, install: installNavigation } = navigation;
