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
  let moved = false;

  const onPointerDown = (event: PointerEvent) => {
    if (event.isPrimary === false) return;
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      lastTouchAt = Date.now();
      startX = event.clientX;
      startY = event.clientY;
      moved = false;
    } else {
      lastTouchAt = 0;
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!lastTouchAt || event.isPrimary === false) return;
    if (Math.hypot(event.clientX - startX, event.clientY - startY) >= 8) {
      moved = true;
      lastTouchAt = 0;
    }
  };

  const clear = () => { lastTouchAt = 0; moved = false; };

  const onContextMenu = (event: MouseEvent) => {
    if (!event.cancelable) return;
    const rawType = (event as PointerEvent).pointerType ?? '';
    const inferred = rawType || (!moved && lastTouchAt && Date.now() - lastTouchAt <= 1000 ? 'touch' : '');
    if (shouldSuppressTouchChrome(event.composedPath(), inferred)) {
      event.preventDefault();
    }
  };

  const onSelectStart = (event: Event) => {
    if (!event.cancelable) return;
    if (!lastTouchAt || moved || Date.now() - lastTouchAt > 1000) return;
    if (shouldSuppressTouchChrome(event.composedPath(), 'touch')) {
      event.preventDefault();
    }
  };

  doc.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
  doc.addEventListener('pointermove', onPointerMove, { capture: true, passive: true });
  doc.addEventListener('pointercancel', clear, { capture: true, passive: true });
  doc.addEventListener('scroll', clear, { capture: true, passive: true });
  doc.addEventListener('contextmenu', onContextMenu, { capture: true });
  doc.addEventListener('selectstart', onSelectStart, { capture: true });

  return () => {
    doc.removeEventListener('pointerdown', onPointerDown, { capture: true });
    doc.removeEventListener('pointermove', onPointerMove, { capture: true });
    doc.removeEventListener('pointercancel', clear, { capture: true });
    doc.removeEventListener('scroll', clear, { capture: true });
    doc.removeEventListener('contextmenu', onContextMenu, { capture: true });
    doc.removeEventListener('selectstart', onSelectStart, { capture: true });
  };
}
