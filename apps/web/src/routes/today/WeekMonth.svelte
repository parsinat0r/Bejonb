<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import { jalaliParts, jalaliToIso, monthLength } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import { trackDrag } from '../../lib/motion/drag';
  import { reducedMotion, springs } from '../../lib/motion/motion-tokens';
  import { springStep } from '../../lib/motion/spring';
  import { gestureFrame } from '../../lib/ui/gesture-frame';
  import WeekStrip from './WeekStrip.svelte';

  let { date, today, onselect, hasTasks }: {
    date: IsoDate; today: IsoDate; onselect: (date: IsoDate) => void; hasTasks: (date: IsoDate) => boolean;
  } = $props();

  let ExpandedMonth: Component<{
    date: IsoDate;
    today: IsoDate;
    onpick: (date: IsoDate) => void;
    onshift: (delta: number) => void;
  }> | null = $state(null);
  let monthLoad: Promise<void> | null = null;

  function loadMonth() {
    if (ExpandedMonth || monthLoad) return monthLoad ?? Promise.resolve();
    monthLoad = import('./ExpandedMonth.svelte')
      .then((m) => {
        ExpandedMonth = m.default;
      })
      .catch(() => {
        monthLoad = null;
      });
    return monthLoad;
  }

  let viewport: HTMLDivElement;
  let week: HTMLDivElement;
  let month: HTMLDivElement;
  let handle: HTMLButtonElement;
  let mode = $state<'week' | 'month'>('week');
  let moving = $state(false);
  let progress = 0;
  let weekHeight = 1;
  let monthHeight = 1;
  let travel = 180;
  let start = 0;
  let pressed = false;
  let dragged = false;
  let interrupted = false;
  let animation = 0;

  const selected = $derived(jalaliParts(date));

  const clamp = (value: number) => Math.min(1, Math.max(0, value));

  function paint(value: number) {
    progress = clamp(value);
    viewport.style.setProperty('--calendar-height', `${weekHeight + (monthHeight - weekHeight) * progress}px`);
    week.style.transform = `translate3d(0, ${-24 * progress}px, 0)`;
    week.style.opacity = String(clamp(1 - progress * 1.8));
    month.style.transform = `translate3d(0, ${-18 * (1 - progress)}px, 0)`;
    month.style.opacity = String(clamp((progress - 0.12) / 0.88));
  }

  const dragFrame = gestureFrame(paint);

  function cancelFrames() {
    cancelAnimationFrame(animation);
    dragFrame.cancel();
  }

  function settle(expand: boolean) {
    cancelFrames();
    const target = expand ? 1 : 0;
    const finish = () => {
      paint(target);
      mode = expand ? 'month' : 'week';
      moving = false;
      week.style.removeProperty('will-change');
      month.style.removeProperty('will-change');
    };
    if (reducedMotion() || progress === target) {
      finish();
      return;
    }
    moving = true;
    let last = performance.now();
    let velocity = 0;
    function frame(time: number) {
      const next = springStep(progress, velocity, target, springs.standard, time - last);
      last = time;
      velocity = next.velocity;
      paint(next.value);
      if (next.value === target && velocity === 0) finish();
      else animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }

  function measure() {
    const nextWeek = week.offsetHeight;
    const nextMonth = month.offsetHeight;
    if (nextWeek === weekHeight && nextMonth === monthHeight) return;
    weekHeight = nextWeek;
    monthHeight = nextMonth;
    paint(progress);
  }

  let resizeRaf = 0;
  function scheduleMeasure() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      measure();
    });
  }

  function begin(event: PointerEvent) {
    if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
    void loadMonth();
    cancelFrames();
    measure();
    travel = Math.max(140, monthHeight - weekHeight);
    start = progress;
    pressed = true;
    dragged = false;
    interrupted = false;
    week.style.willChange = 'transform, opacity';
    month.style.willChange = 'transform, opacity';
  }

  function toggle(event: MouseEvent) {
    if (dragged && event.detail !== 0) {
      dragged = false;
      return;
    }
    void loadMonth();
    settle(mode === 'week');
  }

  function pickMonthDay(day: IsoDate) {
    onselect(day);
    settle(false);
  }

  function shiftMonth(delta: number) {
    const index = selected.year * 12 + selected.month - 1 + delta;
    const year = Math.floor(index / 12);
    const month = index % 12 + 1;
    onselect(jalaliToIso(year, month, Math.min(selected.day, monthLength(year, month))));
  }

  onMount(() => {
    measure();
    const hasIdle = typeof window.requestIdleCallback === 'function';
    const idleId = hasIdle
      ? window.requestIdleCallback(() => void loadMonth())
      : globalThis.setTimeout(() => void loadMonth(), 300);
    const resize = new ResizeObserver(scheduleMeasure);
    resize.observe(week);
    resize.observe(month);
    const stop = trackDrag(handle, {
      onMove(offset) {
        if (interrupted) return;
        if (Math.abs(offset) >= 8) dragged = true;
        if (dragged) dragFrame.move(start + offset / travel);
      },
      onSettle(offset, velocity) {
        pressed = false;
        if (interrupted) return;
        if (!dragged) {
          settle(mode === 'month');
          return;
        }
        const value = clamp(start + offset / travel);
        const expand = velocity >= 0.5 || (velocity > -0.5 && (mode === 'week' ? value >= 0.4 : value > 0.6));
        settle(expand);
      },
      onCancel() {
        pressed = false;
        settle(mode === 'month');
      },
    }, { axis: 'y' });

    function onScroll() {
      if (!pressed || interrupted) return;
      interrupted = true;
      dragged = true;
      settle(mode === 'month');
    }

    handle.addEventListener('pointerdown', begin);
    window.addEventListener('scroll', onScroll, { passive: true });
    const grip = handle;
    return () => {
      if (hasIdle) window.cancelIdleCallback(idleId as number);
      else globalThis.clearTimeout(idleId);
      cancelAnimationFrame(resizeRaf);
      resize.disconnect();
      stop();
      cancelFrames();
      grip.removeEventListener('pointerdown', begin);
      window.removeEventListener('scroll', onScroll);
    };
  });
</script>

<div class="week-month" data-mode={mode}>
  <div class="calendar-viewport" bind:this={viewport}>
    <div class="calendar-layer week-layer" bind:this={week} inert={mode !== 'week' || moving}>
      <WeekStrip {date} {today} {onselect} {hasTasks} />
    </div>
    <div class="calendar-layer month-layer" bind:this={month} inert={mode !== 'month' || moving}>
      {#if ExpandedMonth}
        <ExpandedMonth {date} {today} onpick={pickMonthDay} onshift={shiftMonth} />
      {:else}
        <div class="month-placeholder" aria-hidden="true"></div>
      {/if}
    </div>
  </div>
  <button type="button" bind:this={handle} class="calendar-handle" aria-label="تغییر نمای هفته و ماه"
    aria-expanded={mode === 'month'} onclick={toggle}>
    <span aria-hidden="true"></span>
  </button>
</div>

<style>
  .week-month {
    --week-rows: 1;
    border: 0;
    border-radius: var(--radius-card);
    background: transparent;
  }
  .calendar-viewport {
    position: relative;
    contain: layout paint;
    block-size: var(--calendar-height, calc(var(--week-rows) * 55px + 48px));
    overflow: hidden;
  }
  .calendar-layer { position: absolute; inset: 0 0 auto; }
  .month-layer { opacity: 0; }
  .month-placeholder { min-block-size: 312px; }
  .calendar-handle {
    border: 0;
    background: transparent;
    min-block-size: var(--target-min);
    border-radius: var(--radius-chip);
  }
  .calendar-handle:focus-visible {
    outline: 2px solid var(--md-primary);
    outline-offset: -2px;
  }
  .calendar-handle {
    display: grid;
    place-items: center;
    inline-size: 100%;
    touch-action: none;
  }
  .calendar-handle span {
    inline-size: var(--space-8);
    block-size: var(--space-1);
    border-radius: var(--radius-chip);
    background: var(--md-outline);
    pointer-events: none;
  }
</style>
