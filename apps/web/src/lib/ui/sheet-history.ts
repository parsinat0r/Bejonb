import { popGuard } from '../state/pop-guard';

type SheetEntry = {
  token: number;
  active: boolean;
  closing: boolean;
  onBack: () => void;
  previous?: SheetEntry;
};

const historyKey = 'bejonbSheet';
const consumedEvents = new WeakSet<Event>();
let serial = 0;
let top: SheetEntry | undefined;

function sheetToken(state: unknown): number | undefined {
  if (state === null || typeof state !== 'object' || !(historyKey in state)) return undefined;
  const token = (state as Record<string, unknown>)[historyKey];
  return typeof token === 'number' ? token : undefined;
}

function detach(entry: SheetEntry) {
  entry.active = false;
  if (top === entry) {
    top = entry.previous;
    return;
  }
  let node = top;
  while (node && node.previous !== entry) node = node.previous;
  if (node) node.previous = entry.previous;
  while (top && !top.active) top = top.previous;
}

function stripSheetMarker(state: Record<string, unknown>) {
  const { [historyKey]: _ignored, ...clean } = state;
  if (typeof history !== 'undefined') history.replaceState(clean, '');
}

function resolveSheetPop(state: unknown, overlayOpen: boolean, event?: Event): boolean {
  const token = sheetToken(state);
  let consumed = false;
  while (top) {
    const entry = top;
    if (token !== undefined && token === entry.token) {
      if (consumed || !overlayOpen) {
        consumeEvent(event);
        return true;
      }
      return false;
    }
    detach(entry);
    consumed = true;
    if (!entry.closing) entry.onBack();
  }
  if (consumed) {
    // An orphaned sheet entry left by a fast close should never look like a tab Back.
    if (token !== undefined) stripSheetMarker(state as Record<string, unknown>);
    consumeEvent(event);
    return true;
  }
  if (token === undefined) return false;
  // A stale marker can sit under an overlay opened while its sheet was closing.
  // Let navigation close that overlay instead of swallowing its Back.
  stripSheetMarker(state as Record<string, unknown>);
  if (overlayOpen) return false;
  consumeEvent(event);
  return true;
}

function consumeEvent(event?: Event) {
  if (event) consumedEvents.add(event);
}

/**
 * Consume a popstate for the sheet layer. Both the sheet listener below and the
 * shell's navigation listener call this; whichever runs first owns the event, so
 * behavior does not depend on browser listener ordering (Chromium fires window
 * listeners in registration order even across capture/bubble phases).
 */
export function consumeSheetBack(state: unknown, event?: Event, overlayOpen = false): boolean {
  if (event && consumedEvents.has(event)) return true;
  return resolveSheetPop(state, overlayOpen, event);
}

popGuard.fn = (event, overlayOpen = false) => consumeSheetBack(
  (event as PopStateEvent | undefined)?.state ?? globalThis.history?.state,
  event,
  overlayOpen,
);
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', (event) => {
    if (consumeSheetBack(event.state, event, true)) event.stopImmediatePropagation();
  });
}

/** Give a modal one same-URL Back entry ahead of the shell's tab navigation. */
export function trackSheetBack(onBack: () => void): () => void {
  const token = ++serial;
  const entry: SheetEntry = { token, active: true, closing: false, onBack, previous: top };
  top = entry;
  history.pushState({ ...history.state, [historyKey]: token }, '');

  return () => {
    if (!entry.active || entry.closing) return;
    if (top === entry && sheetToken(history.state) === token) {
      entry.closing = true;
      history.back();
    } else {
      detach(entry);
    }
  };
}
