const EXEMPT_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const CHROME_CLASSES = ['dock-chrome', 'calendar-handle'];

function isElementLike(node: unknown): node is Element {
  return Boolean(node && typeof (node as Element).tagName === 'string');
}

function isExempt(el: Element): boolean {
  if (EXEMPT_TAGS.has(el.tagName)) return true;
  if (el.hasAttribute('data-selectable')) return true;
  const ce = el.getAttribute('contenteditable');
  return ce !== null && ce !== 'false';
}

function isChrome(el: Element): boolean {
  if (el.tagName === 'BUTTON') return true;
  if (el.getAttribute('role') === 'button') return true;
  if (el.hasAttribute('data-ui-chrome') || el.hasAttribute('data-today-row')) return true;
  return CHROME_CLASSES.some((c) => el.classList.contains(c));
}

export function shouldSuppressTouchChrome(path: readonly EventTarget[], pointerType: string): boolean {
  if (pointerType !== 'touch' && pointerType !== 'pen') return false;
  let sawChrome = false;
  for (const node of path) {
    if (!isElementLike(node)) continue;
    if (isExempt(node)) return false;
    if (isChrome(node)) sawChrome = true;
  }
  return sawChrome;
}

export function installTouchChromeGuard(doc: Document): () => void {
  let lastTouchAt = 0;
  let startX = 0;
  let startY = 0;

  const onPointerDown = (event: PointerEvent) => {
    if (event.isPrimary === false) return;
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      lastTouchAt = Date.now();
      startX = event.clientX;
      startY = event.clientY;
    } else {
      lastTouchAt = 0;
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!lastTouchAt || event.isPrimary === false) return;
    if (Math.hypot(event.clientX - startX, event.clientY - startY) >= 8) {
      lastTouchAt = 0;
    }
  };

  const clear = () => { lastTouchAt = 0; };

  const onContextMenu = (event: MouseEvent) => {
    if (!event.cancelable) return;
    const rawType = (event as PointerEvent).pointerType ?? '';
    const inferred = rawType || (lastTouchAt && Date.now() - lastTouchAt <= 1000 ? 'touch' : '');
    if (shouldSuppressTouchChrome(event.composedPath(), inferred)) {
      event.preventDefault();
    }
  };

  const onSelectStart = (event: Event) => {
    if (!event.cancelable) return;
    if (!lastTouchAt || Date.now() - lastTouchAt > 1000) return;
    if (shouldSuppressTouchChrome(event.composedPath(), 'touch')) {
      event.preventDefault();
    }
  };

  const passive: Record<string, EventListener> = {
    pointerdown: onPointerDown as EventListener,
    pointermove: onPointerMove as EventListener,
    pointercancel: clear,
    scroll: clear,
  };
  const cancelable: Record<string, EventListener> = {
    contextmenu: onContextMenu as EventListener,
    selectstart: onSelectStart,
  };
  for (const [type, listener] of Object.entries(passive)) {
    doc.addEventListener(type, listener, { capture: true, passive: true });
  }
  for (const [type, listener] of Object.entries(cancelable)) {
    doc.addEventListener(type, listener, true);
  }
  return () => {
    for (const [type, listener] of Object.entries({ ...passive, ...cancelable })) {
      doc.removeEventListener(type, listener, true);
    }
  };
}
