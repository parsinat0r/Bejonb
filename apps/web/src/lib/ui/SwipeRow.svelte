<script lang="ts">
  import { onMount, tick, type Snippet } from 'svelte';
  import { trackDrag } from '../motion/drag';
  import { reducedMotion, springs } from '../motion/motion-tokens';
  import { SPRING_FALLBACK_EASE, springDurationMs, springEasing } from '../motion/spring';
  import { play } from '../motion/waapi';
  import { gestureFrame } from './gesture-frame';
  import Icon from './Icon.svelte';
  import { ROW_ACTION_WIDTH, ROW_DRAG_SLOP, ROW_HOLD_MS, swipeRowOffset, swipeRowOpen } from './sheet-model';

  let { open, onopen, onclose, onlongpress, children, actions }: {
    open: boolean;
    onopen: () => void;
    onclose: () => void;
    onlongpress?: () => void;
    children: Snippet;
    actions?: Snippet;
  } = $props();

  const trayId = $props.id();
  let foreground: HTMLDivElement;
  let direction = 1;
  let target: boolean | undefined;
  let visual = 0;
  let start = 0;
  let startX = 0;
  let startY = 0;
  let pointer: number | null = null;
  let hold: ReturnType<typeof setTimeout> | undefined;
  let suppressClick = false;
  let holdCommitted = false;
  let alive = false;
  const transform = (offset: number) => `translate3d(${offset * direction}px, 0, 0)`;

  const frame = gestureFrame((offset) => {
    visual = offset;
    foreground.style.transform = transform(offset);
  });

  function cancelHold() {
    if (hold === undefined) return;
    clearTimeout(hold);
    hold = undefined;
    window.removeEventListener('scroll', cancelHold, true);
  }

  function cancelMotion() {
    for (const animation of foreground.getAnimations()) animation.cancel();
  }

  function settle(next: boolean, animate = true) {
    frame.cancel();
    cancelMotion();
    target = next;
    const previous = visual;
    visual = next ? ROW_ACTION_WIDTH : 0;
    foreground.style.setProperty('--row-rest', transform(visual));
    foreground.style.removeProperty('transform');
    if (!animate || reducedMotion() || previous === visual) return;

    const easing = springEasing(springs.snappy);
    void play(foreground, [{ transform: transform(previous) }, { transform: transform(visual) }], {
      easing,
      duration: easing === SPRING_FALLBACK_EASE ? 180 : springDurationMs(springs.snappy),
    });
  }

  function begin(event: PointerEvent) {
    if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;

    direction = getComputedStyle(foreground).direction === 'rtl' ? 1 : -1;
    const rendered = new DOMMatrixReadOnly(getComputedStyle(foreground).transform).m41;
    frame.cancel();
    cancelMotion();
    start = rendered * direction;
    visual = start;
    foreground.style.transform = transform(start);
    pointer = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    suppressClick = false;
    holdCommitted = false;
    cancelHold();

    if (onlongpress) {
      window.addEventListener('scroll', cancelHold, { capture: true, passive: true });
      hold = setTimeout(() => {
        cancelHold();
        suppressClick = true;
        holdCommitted = true;
        onlongpress?.();
      }, ROW_HOLD_MS);
    }
  }

  function trackHold(event: PointerEvent) {
    if (event.pointerId === pointer &&
      Math.hypot(event.clientX - startX, event.clientY - startY) >= ROW_DRAG_SLOP) cancelHold();
  }

  function toggle() {
    if (open) onclose();
    else onopen();
  }

  $effect(() => {
    if (foreground && open !== target) {
      if (target === undefined) direction = getComputedStyle(foreground).direction === 'rtl' ? 1 : -1;
      settle(open, target !== undefined);
    }
  });

  onMount(() => {
    alive = true;
    const stop = trackDrag(foreground, {
      onMove(offset) {
        cancelHold();
        // A fired long press owns the sequence until release.
        if (holdCommitted) return;
        suppressClick = true;
        frame.move(swipeRowOffset(start, offset * direction));
      },
      onSettle(offset, velocity) {
        pointer = null;
        cancelHold();
        if (holdCommitted) {
          holdCommitted = false;
          settle(open);
          return;
        }
        suppressClick = true;
        const next = swipeRowOpen(open, swipeRowOffset(start, offset * direction), velocity * direction);
        settle(next);
        if (next !== open) {
          if (next) onopen();
          else onclose();
          void tick().then(() => { if (alive && pointer === null && target !== open) settle(open); });
        }
      },
      onCancel() {
        pointer = null;
        holdCommitted = false;
        cancelHold();
        if (alive) settle(open);
      },
    }, { axis: 'x', axisLock: ROW_DRAG_SLOP });

    foreground.addEventListener('pointerdown', begin);
    foreground.addEventListener('pointermove', trackHold);
    foreground.addEventListener('click', stopGestureClick, true);
    const element = foreground;
    return () => {
      alive = false;
      stop();
      element.removeEventListener('pointerdown', begin);
      element.removeEventListener('pointermove', trackHold);
      element.removeEventListener('click', stopGestureClick, true);
      frame.cancel();
      cancelHold();
      for (const animation of element.getAnimations()) animation.cancel();
    };
  });

  function stopGestureClick(event: MouseEvent) {
    if (!suppressClick || event.detail === 0) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }
</script>

<div class="swipe-row">
  <div class="swipe-actions" id={trayId} aria-hidden={!open} inert={!open}>
    {@render actions?.()}
  </div>
  <div class="swipe-foreground" bind:this={foreground}>
    {@render children()}
    {#if actions}
      <button type="button" class="row-control" aria-label="کنش‌های ردیف"
        aria-expanded={open} aria-controls={trayId} onclick={toggle}>
        <Icon name="more" size={20} />
      </button>
    {/if}
  </div>
</div>

<style>
  .swipe-row {
    position: relative;
    overflow: hidden;
    border-radius: var(--radius-control);
    background: var(--md-tertiary-container);
    color: var(--md-on-tertiary-container);
  }

  .swipe-actions {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    inline-size: 88px;
    display: grid;
    place-items: center;
  }

  .swipe-foreground {
    position: relative;
    display: flex;
    align-items: stretch;
    touch-action: pan-y;
    background: var(--md-surface);
    color: var(--md-on-surface);
    transform: var(--row-rest, translate3d(0, 0, 0));
  }

  .row-control {
    flex: none;
    min-inline-size: var(--target-min);
    min-block-size: var(--target-min);
    border: 0;
    background: transparent;
  }

  .row-control:focus-visible {
    outline: 2px solid var(--md-primary);
    outline-offset: -2px;
  }
</style>
