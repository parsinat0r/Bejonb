<script lang="ts">
  import { onMount } from 'svelte';
  import { addDays, weekdayIso } from '../../lib/domain/date/gregorian';
  import { formatJalali, jalaliParts, jalaliToIso, monthLength } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { trackDrag } from '../../lib/motion/drag';
  import { reducedMotion, springs } from '../../lib/motion/motion-tokens';
  import { springStep } from '../../lib/motion/spring';
  import { gestureFrame } from '../../lib/ui/gesture-frame';
  import Icon from '../../lib/ui/Icon.svelte';
  import WeekStrip from './WeekStrip.svelte';

  let { date, today, onselect, hasTasks }: {
    date: IsoDate; today: IsoDate; onselect: (date: IsoDate) => void; hasTasks: (date: IsoDate) => boolean;
  } = $props();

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

  const dayLabels = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
  const selected = $derived(jalaliParts(date));
  const monthStart = $derived(jalaliToIso(selected.year, selected.month, 1));
  const leading = $derived((weekdayIso(monthStart) + 1) % 7);
  const days = $derived(Array.from({ length: leading + monthLength(selected.year, selected.month) },
    (_, index) => index < leading ? null : addDays(monthStart, index - leading)));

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
    weekHeight = week.offsetHeight;
    monthHeight = month.offsetHeight;
    paint(progress);
  }

  function begin(event: PointerEvent) {
    if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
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
    const resize = new ResizeObserver(measure);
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
      <nav class="month-nav" aria-label="ماه">
        <button type="button" class="shell-action" aria-label="ماه قبل" onclick={() => shiftMonth(-1)}>
          <Icon name="chevron-right" size={20} />
        </button>
        <span>{formatJalali(monthStart, 'long')}</span>
        <button type="button" class="shell-action" aria-label="ماه بعد" onclick={() => shiftMonth(1)}>
          <Icon name="chevron-left" size={20} />
        </button>
      </nav>
      <div class="month-grid">
        {#each dayLabels as day (day)}<span aria-hidden="true">{day}</span>{/each}
        {#each days as day, index (index)}
          {#if day}
            <button type="button" data-month-date={day} aria-label={formatJalali(day, 'long')}
              aria-pressed={day === date} aria-current={day === today ? 'date' : undefined}
              onclick={() => pickMonthDay(day)}>
              {toPersianDigits(jalaliParts(day).day)}
            </button>
          {:else}
            <span aria-hidden="true"></span>
          {/if}
        {/each}
      </div>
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
    border: 1px solid var(--md-outline-variant);
    border-radius: var(--radius-card);
    background: var(--md-surface-container-low);
  }
  .calendar-viewport {
    position: relative;
    contain: layout paint;
    block-size: var(--calendar-height, calc(var(--week-rows) * 55px + 48px));
    overflow: hidden;
  }
  .calendar-layer { position: absolute; inset: 0 0 auto; }
  .month-layer { opacity: 0; }
  .month-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-inline: var(--space-1);
  }
  .month-grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    text-align: center;
    padding-block-end: var(--space-1);
  }
  .month-grid button,
  .calendar-handle {
    border: 0;
    background: transparent;
    min-block-size: var(--target-min);
    border-radius: var(--radius-chip);
  }
  .month-grid button[aria-pressed='true'] {
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
  }
  .month-grid button:focus-visible,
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
