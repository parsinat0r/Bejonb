import { get, writable, type Writable } from 'svelte/store';
import { registerSW } from 'virtual:pwa-register';

/**
 * True while a new service worker is installed and waiting for the learner to
 * accept the update snackbar. Nothing activates it on its own.
 */
export const updateReady: Writable<boolean> = writable(false);

type UpdateServiceWorker = (reloadPage?: boolean) => Promise<void>;

let updateServiceWorker: UpdateServiceWorker | null = null;
let started = false;
const listeners: Array<() => void> = [];

function notify(): void {
  updateReady.set(true);
  for (const listener of [...listeners]) listener();
}

function startRegistration(): void {
  updateServiceWorker = registerSW({
    // We schedule registration ourselves after first paint/idle.
    immediate: false,
    onNeedRefresh: notify,
    onOfflineReady: () => {
      // The shell is available offline; no UI is required for this state.
    },
  });
}

function scheduleAfterPaint(): void {
  const run = () => {
    startRegistration();
  };
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(run, { timeout: 3000 });
  } else {
    // Safari versions without requestIdleCallback: wait briefly after load so
    // registration never competes with the first paint.
    window.setTimeout(run, 200);
  }
}

/**
 * Registers the precaching service worker after the first paint. A waiting
 * update is held behind `updateReady` and `onUpdate` is called so the shell can
 * show the «نسخه جدید آماده‌ست» action. Calling this again only adds a listener.
 */
export function registerServiceWorker(onUpdate: () => void): void {
  listeners.push(onUpdate);
  if (started) {
    if (get(updateReady)) onUpdate();
    return;
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  started = true;
  if (document.readyState === 'complete') {
    scheduleAfterPaint();
  } else {
    window.addEventListener('load', scheduleAfterPaint, { once: true });
  }
}

/**
 * Activates the waiting worker only when the learner pressed the update action,
 * then reloads into the new build. Safe to call with no pending update.
 */
export async function activateUpdate(): Promise<void> {
  if (!updateServiceWorker || !get(updateReady)) return;
  try {
    await updateServiceWorker(true);
  } finally {
    updateReady.set(false);
  }
}
