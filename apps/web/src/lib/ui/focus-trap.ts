const FOCUSABLE = [
  'a[href]', 'button', 'input:not([type="hidden"])', 'select', 'textarea',
  'summary', '[contenteditable="true"]', '[tabindex]',
].join(',');

export function nextTabIndex(current: number, count: number, reverse: boolean): number {
  if (count === 0) return -1;
  if (current < 0) return reverse ? count - 1 : 0;
  return (current + (reverse ? -1 : 1) + count) % count;
}

export function trapModalTab(container: HTMLElement, event: KeyboardEvent): HTMLElement | undefined {
  if (event.key !== 'Tab' || event.defaultPrevented) return;
  const stops = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE))
    .filter((element) => (element.tabIndex >= 0 || element.matches('summary:not([tabindex])')) &&
      !element.matches(':disabled') && !element.closest('[inert], [hidden], details:not([open]) > :not(summary)') && element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility === 'visible')
    .sort((a, b) => tabOrder(a) - tabOrder(b));
  const index = nextTabIndex(stops.findIndex((element) => element === document.activeElement),
    stops.length, event.shiftKey);
  event.preventDefault();
  const next = stops[index] ?? container;
  next.focus({ preventScroll: true });
  return next;
}

function tabOrder(element: HTMLElement): number {
  return element.tabIndex > 0 ? element.tabIndex : Number.MAX_SAFE_INTEGER;
}
