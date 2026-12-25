<script lang="ts">
  import { onMount, tick, type Snippet } from 'svelte';
  import { trackDrag } from '../motion/drag';
  import { durations, reducedMotion, springs } from '../motion/motion-tokens';
  import { SPRING_FALLBACK_EASE, springDurationMs, springEasing } from '../motion/spring';
  import { play } from '../motion/waapi';
  import { undoQueue } from '../state/undo.svelte';
  import { trapModalTab } from './focus-trap';
  import { gestureFrame } from './gesture-frame';
  import Icon from './Icon.svelte';
  import { trackSheetBack } from './sheet-history';
  import { settleTarget, sheetDismiss } from './sheet-model';
  import type { SheetSnap } from './sheet-model';

  let { open, onclose, onclosed, title, children, footer, returnFocus, initialFocus, fit = false }: {
    open: boolean;
    onclose: () => void;
    onclosed?: () => void;
    title: string;
    children: Snippet;
    footer?: Snippet;
    fit?: boolean;
    initialFocus?: HTMLElement;
    returnFocus?: HTMLElement | null;
  } = $props();

  const titleId = $props.id();
  let dialog: HTMLDialogElement;
  let panel: HTMLDivElement;
  let body: HTMLDivElement;
  let scrim!: HTMLButtonElement;
  let handle: HTMLButtonElement;
  let closeButton: HTMLButtonElement;
  let previousFocus: HTMLElement | null = null;
  let releaseHistory: (() => void) | undefined;
  let stopDragging: (() => void) | undefined;
  let resting: 0 | 0.5 = $state(0);
  let visual = 0;
  let height = 1;
  let start = 0;
  let animationId = 0;
  let closing = false;
  let closeRequested = false;
  let alive = $state(false);
  let modalCounted = false;
  let wasDrag = false;
  let dragCalm = false;

  function markModalOpen() {
    if (modalCounted) return;
    modalCounted = true;
    undoQueue.enterModal();
  }

  function markModalClosed() {
    if (!modalCounted) return;
    modalCounted = false;
    undoQueue.leaveModal();
  }

  const transform = (offset: number) => `translate3d(0, ${offset}px, 0)`;
  const fraction = (offset: number) => Math.min(1, Math.max(0, offset / height));

  function paint(offset: number) {
    visual = offset;
    if (!dragCalm) panel.style.transform = transform(offset);
    scrim.style.opacity = String(1 - fraction(offset));
  }

  const frame = gestureFrame(paint);

  function cancelMotion() {
    animationId++;
    frame.cancel();
    for (const element of [panel, scrim]) {
      for (const animation of element?.getAnimations() ?? []) animation.cancel();
    }
    return animationId;
  }

  function activeOffset() {
    if (!reducedMotion() && panel.getAnimations().length > 0) {
      return new DOMMatrixReadOnly(getComputedStyle(panel).transform).m42;
    }
    return visual;
  }

  function animateTo(next: SheetSnap, fadingIn = false) {
    const current = activeOffset();
    const opacity = fadingIn ? 0 : Number(getComputedStyle(scrim).opacity);
    const id = cancelMotion();
    panel.style.removeProperty('will-change');
    panel.style.removeProperty('transform');
    panel.style.setProperty('--sheet-rest', `translate3d(0, ${next * 100}%, 0)`);
    if (fit) {
      if (next === 0.5) panel.style.setProperty('--sheet-fit-height', `${height}px`);
      else panel.style.removeProperty('--sheet-fit-height');
    }
    panel.style.setProperty('--sheet-hidden', next === 0.5 ? '50%' : '0px');
    height = Math.max(1, panel.offsetHeight);
    scrim.style.opacity = String(1 - next);
    visual = height * next;

    const calm = reducedMotion();
    const easing = springEasing(springs.standard);
    const duration = easing === SPRING_FALLBACK_EASE ? durations.dur3 : springDurationMs(springs.standard);
    const fades = play(scrim, [{ opacity }, { opacity: 1 - next }], {
      duration: durations.dur1, easing: 'ease-out',
    });
    const translation = !calm && current !== visual
      ? play(panel, [{ transform: transform(current) }, { transform: transform(visual) }], { duration, easing })
      : Promise.resolve();

    void Promise.all([fades, translation]).then(() => {
      if (!alive || id !== animationId || next !== 1 || open) return;
      dialog.close();
      markModalClosed();
      releaseHistory?.();
      releaseHistory = undefined;
      closing = false;
      previousFocus?.focus({ preventScroll: true });
      previousFocus = null;
      onclosed?.();
    });
  }

  function snapTo(next: 0 | 0.5) {
    const chrome = panel.offsetHeight - body.offsetHeight;
    resting = fit && next === 0.5 && height / 2 < chrome + 48 ? 0 : next;
    animateTo(resting);
  }

  function ensureHistory() {
    releaseHistory ??= trackSheetBack(() => {
      releaseHistory = undefined;
      requestClose();
    });
  }

  function requestClose() {
    if (!open || closeRequested) return;
    closeRequested = true;
    onclose();
    void tick().then(() => {
      closeRequested = false;
      if (alive && open) {
        ensureHistory();
        snapTo(resting);
      }
    });
  }

  function startDrag(event: PointerEvent) {
    if (!open || closing || event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
    height = Math.max(1, panel.offsetHeight);
    start = activeOffset();
    cancelMotion();
    wasDrag = false;
    dragCalm = reducedMotion();
    if (!dragCalm) panel.style.willChange = 'transform';
    paint(start);
  }

  function toggleHeight(event: MouseEvent) {
    if (wasDrag && event.detail !== 0) {
      wasDrag = false;
      return;
    }
    height = Math.max(1, panel.offsetHeight);
    snapTo(resting === 0 ? 0.5 : 0);
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      requestClose();
    } else {
      if (event.key === 'Tab' && open && panel.getAnimations().length) cancelMotion();
      const next = trapModalTab(dialog, event);
      if (next && body.contains(next)) {
        const area = body.getBoundingClientRect();
        const bounds = next.getBoundingClientRect();
        if (bounds.top < area.top) body.scrollTop += bounds.top - area.top;
        else if (bounds.bottom > area.bottom) body.scrollTop += bounds.bottom - area.bottom;
      }
    }
  }

  $effect(() => {
    if (!dialog || !alive) return;
    if (open) {
      if (!dialog.open) {
        const active = document.activeElement;
        previousFocus = returnFocus ?? (active instanceof HTMLElement ? active : null);
        dialog.showModal();
        markModalOpen();
        height = Math.max(1, panel.offsetHeight);
        visual = height;
        body.scrollTop = 0;
        (initialFocus ?? closeButton).focus({ preventScroll: true });
        resting = 0;
        ensureHistory();
        installDrag();
        animateTo(0, true);
      } else if (closing) {
        closing = false;
        ensureHistory();
        installDrag();
        snapTo(resting);
      }
    } else if (dialog.open && !closing) {
      closing = true;
      stopDragging?.();
      stopDragging = undefined;
      animateTo(1);
    }
  });

  function installDrag() {
    const element = handle;
    const stop = trackDrag(element, {
      onMove(offset) {
        if (closing) return;
        if (Math.abs(offset) >= 8) wasDrag = true;
        frame.move(Math.min(height, Math.max(0, start + offset)));
      },
      onSettle(offset, velocity) {
        if (closing) return;
        wasDrag ||= Math.abs(offset) >= 8;
        frame.cancel();
        if (!wasDrag) {
          snapTo(resting);
          return;
        }
        const target = settleTarget(fraction(start + offset), velocity);
        if (target === 1 || sheetDismiss(offset / height, velocity)) {
          panel.style.removeProperty('will-change');
          requestClose();
        } else {
          snapTo(target);
        }
      },
      onCancel() {
        if (alive && !closing) snapTo(resting);
      },
    }, { axis: 'y' });

    element.addEventListener('pointerdown', startDrag);
    stopDragging = () => {
      stop();
      element.removeEventListener('pointerdown', startDrag);
    };
  }

  onMount(() => {
    alive = true;
    const modal = dialog;
    const geometry = new ResizeObserver(() => {
      if (!modal.open || closing) return;
      const measured = Math.max(1, panel.offsetHeight);
      if (measured === height) return;
      height = measured;
      if (!panel.style.transform) visual = height * resting;
      if (resting === 0.5 && fit && body.offsetHeight < 48) snapTo(0);
    });
    geometry.observe(panel, { box: 'border-box' });
    return () => {
      geometry.disconnect();
      alive = false;
      stopDragging?.();
      cancelMotion();
      if (modal.open) {
        modal.close();
        previousFocus?.focus({ preventScroll: true });
      }
      markModalClosed();
      releaseHistory?.();
    };
  });
</script>

<dialog bind:this={dialog} aria-modal="true" aria-labelledby={titleId}
  onkeydown={onKeydown} oncancel={(event) => { event.preventDefault(); requestClose(); }}>
  <button class="sheet-scrim" bind:this={scrim} type="button" aria-hidden="true" tabindex="-1" onclick={requestClose}></button>
  <div class={['sheet-panel', { fit }]} bind:this={panel}>
    <header>
      <button class="sheet-handle" type="button" bind:this={handle}
        aria-label="تغییر ارتفاع برگه" aria-expanded={resting === 0} onclick={toggleHeight}>
        <span aria-hidden="true"></span>
      </button>
      <div class="sheet-heading">
        <h2 class="route-heading" id={titleId}>{title}</h2>
        <button class="sheet-close" type="button" aria-label="بستن" bind:this={closeButton} onclick={requestClose}>
          <Icon name="close" size={20} />
        </button>
      </div>
    </header>
    <div class="sheet-body" bind:this={body}>
      {@render children()}
    </div>
    {#if footer}<footer class="sheet-footer">{@render footer()}</footer>{/if}
  </div>
</dialog>

<style>
  dialog {
    --sheet-inset: var(--keyboard-inset, 0px);
    --sheet-height: min(80dvh, 38rem, calc(100dvh - var(--sheet-inset) - max(16px, env(safe-area-inset-top))));
    position: fixed;
    inset: 0;
    margin: 0;
    inline-size: 100%;
    block-size: 100%;
    max-inline-size: none;
    max-block-size: none;
    padding: 0;
    padding-block-end: var(--sheet-inset);
    overflow: clip;
    border: 0;
    background: transparent;
    color: var(--md-on-surface);
  }

  dialog[open] {
    display: grid;
    align-items: end;
    justify-items: center;
  }

  dialog::backdrop {
    background: transparent;
  }

  .sheet-scrim {
    position: absolute;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    border: 0;
    background: rgb(0 0 0 / 0.32);
  }

  .sheet-panel {
    position: relative;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto var(--sheet-hidden, 0px);
    inline-size: min(100%, 36rem);
    block-size: var(--sheet-height);
    overflow: clip;
    border-start-start-radius: var(--radius-hero);
    border-start-end-radius: var(--radius-hero);
    background: var(--md-surface-container-low);
    transform: var(--sheet-rest, translate3d(0, 0, 0));
  }

  .sheet-panel.fit { block-size: var(--sheet-fit-height, auto); max-block-size: var(--sheet-height); }

  .sheet-close {
    display: grid;
    place-items: center;
    min-inline-size: 48px;
    min-block-size: 48px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--md-on-surface-variant);
    cursor: pointer;
  }

  .sheet-close:focus-visible {
    outline: 2px solid var(--md-primary);
    outline-offset: -2px;
  }

  .sheet-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding-inline: max(var(--space-5), env(safe-area-inset-left), env(safe-area-inset-right));
  }

  .sheet-handle {
    display: grid;
    place-items: center;
    inline-size: 100%;
    min-block-size: var(--target-min);
    border: 0;
    background: transparent;
    touch-action: none;
  }

  .sheet-handle span {
    inline-size: var(--space-8);
    block-size: var(--space-1);
    border-radius: var(--radius-chip);
    background: var(--md-outline);
    pointer-events: none;
  }

  .sheet-handle:focus-visible {
    outline: 2px solid var(--md-primary);
    outline-offset: -3px;
  }

  .sheet-footer {
    padding: var(--space-2) max(var(--space-5), env(safe-area-inset-left), env(safe-area-inset-right));
    padding-block-end: max(var(--space-3), env(safe-area-inset-bottom));
  }

  .sheet-body {
    padding: var(--space-4) max(var(--space-5), env(safe-area-inset-left), env(safe-area-inset-right));
    padding-block-end: max(var(--space-4), env(safe-area-inset-bottom));
    overflow: auto;
    overscroll-behavior: contain;
    touch-action: pan-y;
  }
</style>
