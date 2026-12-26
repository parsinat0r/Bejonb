<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { reducedMotion, springs } from '../../lib/motion/motion-tokens';
  import { SPRING_FALLBACK_EASE, springDurationMs, springEasing } from '../../lib/motion/spring';
  import { play } from '../../lib/motion/waapi';
  import { gestureFrame } from '../../lib/ui/gesture-frame';
  import Icon from '../../lib/ui/Icon.svelte';
  import { ROW_DRAG_SLOP, ROW_HOLD_MS, taskOffset, taskRelease } from '../../lib/ui/sheet-model';

  let { enabled = true, onlongpress, oncommit, children }: {
    enabled?: boolean;
    onlongpress?: () => void;
    oncommit?: (direction: 'right' | 'left') => void;
    children: Snippet;
  } = $props();

  let fg: HTMLDivElement;
  let leftEl: HTMLDivElement;
  let rightEl: HTMLDivElement;
  let hold: ReturnType<typeof setTimeout> | undefined;
  let suppressClick = false;
  let held = false;
  let physX = 0;
  let motionId = 0;

  function paint(x: number) {
    fg.style.transform = `translate3d(${x}px, 0, 0)`;
    const f = Math.min(1, Math.abs(x) / 88);
    const t = reducedMotion() ? '' : `scale(${0.4 + 0.6 * f}) rotate(${Math.sign(x) * 45 * (1 - f)}deg)`;
    leftEl.style.opacity = x > 0 ? String(f) : '0';
    rightEl.style.opacity = x < 0 ? String(f) : '0';
    (leftEl.firstElementChild as HTMLElement).style.transform = t;
    (rightEl.firstElementChild as HTMLElement).style.transform = t;
  }

  const frame = gestureFrame(paint);

  function clearHold() {
    if (hold === undefined) return;
    clearTimeout(hold);
    hold = undefined;
    window.removeEventListener('scroll', clearHold, true);
  }

  function settle() {
    frame.cancel();
    const prev = physX;
    physX = 0;
    const id = ++motionId;
    for (const a of fg.getAnimations()) a.cancel();
    leftEl.style.opacity = '0';
    rightEl.style.opacity = '0';
    if (!prev || reducedMotion()) {
      fg.style.transform = '';
      return;
    }
    const easing = springEasing(springs.standard);
    void play(fg, [{ transform: `translate3d(${prev}px, 0, 0)` }, { transform: 'translate3d(0, 0, 0)' }], {
      easing,
      duration: easing === SPRING_FALLBACK_EASE ? 180 : springDurationMs(springs.standard),
    }).then(() => { if (motionId === id) fg.style.transform = ''; });
  }

  onMount(() => {
    let activeId: number | null = null;
    let locked = false;
    let armed = false;
    let sX = 0;
    let sY = 0;
    let lastX = 0;

    const finish = (cancelled: boolean) => {
      if (activeId === null) return;
      const id = activeId;
      activeId = null;
      locked = false;
      clearHold();
      try { if (fg.hasPointerCapture?.(id)) fg.releasePointerCapture(id); } catch { /* noop */ }
      if (held) { held = false; settle(); return; }
      const action = taskRelease(physX, cancelled);
      armed = false;
      settle();
      if (action && oncommit) oncommit(action === 'complete' ? 'right' : 'left');
    };

    const onDown = (e: PointerEvent) => {
      if (!enabled || !oncommit || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target instanceof Element && e.target.closest('button, a, input, textarea, select') && !e.target.closest('[data-row-drag]')) return;
      const r = fg.getBoundingClientRect();
      if (e.clientX - r.left < 16 || r.right - e.clientX < 16) return;
      for (const a of fg.getAnimations()) a.cancel();
      motionId++;
      activeId = e.pointerId;
      locked = false;
      armed = false;
      held = false;
      suppressClick = false;
      physX = 0;
      sX = lastX = e.clientX;
      sY = e.clientY;
      if (onlongpress) {
        window.addEventListener('scroll', clearHold, { capture: true, passive: true });
        hold = setTimeout(() => { clearHold(); suppressClick = true; held = true; onlongpress?.(); }, ROW_HOLD_MS);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== activeId) return;
      const dx = e.clientX - sX;
      const dy = e.clientY - sY;
      if (!locked) {
        if (Math.hypot(dx, dy) < ROW_DRAG_SLOP) return;
        clearHold();
        if (Math.abs(dx) <= 1.25 * Math.abs(dy)) { finish(true); return; }
        locked = true;
        suppressClick = true;
        try { fg.setPointerCapture(e.pointerId); } catch { /* noop */ }
        physX = taskOffset(0, dx);
      } else {
        physX = taskOffset(physX, e.clientX - lastX);
      }
      lastX = e.clientX;
      const nowArmed = Math.abs(physX) >= 88;
      if (nowArmed && !armed && !reducedMotion()) { try { navigator.vibrate?.(8); } catch { /* noop */ } }
      armed = nowArmed;
      frame.move(physX);
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== activeId) return;
      if (locked && !held) physX = taskOffset(physX, e.clientX - lastX);
      finish(!locked);
    };
    const onAbort = () => finish(true);
    const stopClick = (e: MouseEvent) => {
      if (!suppressClick || e.detail === 0) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    };

    fg.addEventListener('pointerdown', onDown);
    fg.addEventListener('pointermove', onMove);
    fg.addEventListener('pointerup', onUp);
    fg.addEventListener('pointercancel', onAbort);
    fg.addEventListener('lostpointercapture', onAbort);
    fg.addEventListener('click', stopClick, true);
    window.addEventListener('blur', onAbort);
    document.addEventListener('visibilitychange', onAbort);
    return () => {
      frame.cancel();
      clearHold();
      for (const a of fg.getAnimations()) a.cancel();
      fg.removeEventListener('pointerdown', onDown);
      fg.removeEventListener('pointermove', onMove);
      fg.removeEventListener('pointerup', onUp);
      fg.removeEventListener('pointercancel', onAbort);
      fg.removeEventListener('lostpointercapture', onAbort);
      fg.removeEventListener('click', stopClick, true);
      window.removeEventListener('blur', onAbort);
      document.removeEventListener('visibilitychange', onAbort);
    };
  });
</script>

<div class="ts-wrap">
  <div class="ts-rev left" bind:this={leftEl} aria-hidden="true"><span><Icon name="check" size={22} /></span></div>
  <div class="ts-rev right" bind:this={rightEl} aria-hidden="true"><span><Icon name="repeat" size={22} /></span></div>
  <div class="ts-fg" bind:this={fg}>{@render children()}</div>
</div>

<style>
  .ts-wrap { position: relative; overflow: hidden; border-radius: var(--radius-control); }
  .ts-rev { position: absolute; inset-block: 0; inline-size: 100%; display: flex; align-items: center; padding-inline: 24px; opacity: 0; pointer-events: none; direction: ltr; }
  .ts-rev span { display: grid; place-items: center; }
  .ts-rev.left { left: 0; justify-content: flex-start; background: var(--md-secondary-container); color: var(--md-on-secondary-container); }
  .ts-rev.right { right: 0; justify-content: flex-end; background: var(--md-tertiary-container); color: var(--md-on-tertiary-container); }
  .ts-fg { position: relative; display: flex; align-items: stretch; touch-action: pan-y pinch-zoom; background: var(--md-surface); color: var(--md-on-surface); }
</style>
