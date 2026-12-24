type SheetEntry = { active: boolean; previous?: SheetEntry };

const historyKey = 'bejonbSheet';
let serial = 0;
let top: SheetEntry | undefined;

/** Give a modal one same-URL Back entry ahead of the shell's tab navigation. */
export function trackSheetBack(onBack: () => void): () => void {
  const token = ++serial;
  const entry = { active: true, previous: top };
  let closing = false;
  top = entry;
  history.pushState({ ...history.state, [historyKey]: token }, '');

  function detach() {
    entry.active = false;
    window.removeEventListener('popstate', pop, true);
    while (top && !top.active) top = top.previous;
  }

  function pop(event: PopStateEvent) {
    if (top !== entry || event.state?.[historyKey] === token) return;
    event.stopImmediatePropagation();
    detach();
    if (!closing) onBack();
  }

  window.addEventListener('popstate', pop, true);

  return () => {
    if (!entry.active || closing) return;
    if (top === entry && history.state?.[historyKey] === token) {
      closing = true;
      history.back();
    } else {
      detach();
    }
  };
}
