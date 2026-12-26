<script lang="ts">
  import { formatGregorian, weekdayIso } from '../../lib/domain/date/gregorian';
  import { formatHijri } from '../../lib/domain/date/hijri';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { CalendarDay, CalendarSystem } from '../../lib/domain/date/month-model';
  import { filterOccasions } from '../../lib/domain/date/occasions';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import type { IsoDate } from '../../lib/domain/model';
  import type { CategoryFilter } from '../../lib/state/calendar-view.svelte';

  let { days, system, selectedDate, categories, taskCounts, onselect, onshift }: {
    days: CalendarDay[];
    system: CalendarSystem;
    selectedDate: IsoDate;
    categories: CategoryFilter;
    taskCounts: ReadonlyMap<IsoDate, number>;
    onselect: (date: IsoDate, trigger: HTMLElement) => void;
    onshift: (delta: number) => void;
  } = $props();

  const weekdays = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
  const leading = $derived(days.length ? (weekdayIso(days[0]!.date) + 1) % 7 : 0);
  const weeks = $derived.by(() => {
    const slots: Array<{ kind: 'pad'; key: string } | { kind: 'day'; day: CalendarDay; index: number }> = [
      ...Array.from({ length: leading }, (_, i) => ({ kind: 'pad' as const, key: `pad-${i}` })),
      ...days.map((day, index) => ({ kind: 'day' as const, day, index })),
    ];
    const rows: typeof slots[] = [];
    for (let i = 0; i < slots.length; i += 7) {
      rows.push(slots.slice(i, i + 7));
    }
    return rows;
  });
  let rovingDate = $state<IsoDate | null>(null);
  let gridEl = $state<HTMLDivElement>();

  const focusDate = $derived(
    rovingDate && days.some((d) => d.date === rovingDate)
      ? rovingDate
      : days.some((d) => d.date === selectedDate)
        ? selectedDate
        : days[0]?.date ?? null,
  );

  function dayNumber(day: CalendarDay): string {
    if (system === 'gregorian') return String(day.gregorian.day);
    if (system === 'hijri') return toPersianDigits(day.hijri.day);
    return toPersianDigits(day.jalali.day);
  }

  function cornerStart(day: CalendarDay): string {
    if (system === 'jalali') return String(day.gregorian.day);
    return toPersianDigits(day.jalali.day);
  }

  function cornerEnd(day: CalendarDay): string {
    if (system === 'hijri') return String(day.gregorian.day);
    return toPersianDigits(day.hijri.day);
  }

  function describeDay(day: CalendarDay, occasionCount: number, taskCount: number): string {
    const visible = `${cornerStart(day)} ${cornerEnd(day)} ${dayNumber(day)}${day.isHoliday ? ' تعطیل' : ''}`;
    const parts = [visible, formatJalali(day.date, 'long'), formatGregorian(day.date, 'compact-en'), formatHijri(day.date)];
    if (day.isHoliday) parts.push('تعطیل رسمی');
    else if (day.isRedDay) parts.push('جمعه');
    if (occasionCount > 0) parts.push(`${toPersianDigits(occasionCount)} مناسبت`);
    if (taskCount > 0) parts.push(`${toPersianDigits(taskCount)} وظیفه`);
    return parts.join('، ');
  }

  function moveFocus(nextIndex: number) {
    const target = days[Math.max(0, Math.min(days.length - 1, nextIndex))];
    if (!target) return;
    rovingDate = target.date;
    gridEl?.querySelector<HTMLButtonElement>(`[data-date="${target.date}"]`)?.focus();
  }

  function onKeydown(event: KeyboardEvent, index: number) {
    if (event.key === 'PageUp') { event.preventDefault(); onshift(-1); return; }
    if (event.key === 'PageDown') { event.preventDefault(); onshift(1); return; }
    const col = (leading + index) % 7;
    if (event.key === 'ArrowLeft') { event.preventDefault(); moveFocus(index + 1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); moveFocus(index - 1); }
    else if (event.key === 'ArrowDown') { event.preventDefault(); moveFocus(index + 7); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); moveFocus(index - 7); }
    else if (event.key === 'Home') { event.preventDefault(); moveFocus(index - col); }
    else if (event.key === 'End') { event.preventDefault(); moveFocus(index + (6 - col)); }
  }
</script>

<div class="cal-grid" role="grid" aria-label="جدول ماه" bind:this={gridEl}>
  <div class="cal-row cal-weekdays" role="row">
    {#each weekdays as label, i (i)}
      <span role="columnheader" class={{ red: i === 6 }}>{label}</span>
    {/each}
  </div>

  {#each weeks as week, w (w)}
    <div class="cal-cells" role="row">
      {#each week as slot (slot.kind === 'pad' ? slot.key : slot.day.date)}
        {#if slot.kind === 'pad'}
          <span class="cal-pad" aria-hidden="true"></span>
        {:else}
          <button
            type="button"
            role="gridcell"
            class={['cal-cell', { red: slot.day.isRedDay, today: slot.day.isToday, selected: slot.day.date === selectedDate }]}
            data-date={slot.day.date}
            data-tour="day"
            aria-current={slot.day.isToday ? 'date' : undefined}
            aria-selected={slot.day.date === selectedDate}
            aria-label={describeDay(slot.day, filterOccasions(slot.day.occasions, categories).length, taskCounts.get(slot.day.date) ?? 0)}
            tabindex={slot.day.date === focusDate ? 0 : -1}
            onclick={(event) => {
              rovingDate = slot.day.date;
              onselect(slot.day.date, event.currentTarget);
            }}
            onkeydown={(event) => onKeydown(event, slot.index)}
          >
            <span class="cal-corners" aria-hidden="true">
              <span class="c-start">{cornerStart(slot.day)}</span>
              <span class="c-end">{cornerEnd(slot.day)}</span>
            </span>
            <span class="cal-num">{dayNumber(slot.day)}</span>
            {#if slot.day.isHoliday}<span class="cal-hol">تعطیل</span>{/if}
            <span class="cal-dots" aria-hidden="true">
              {#if filterOccasions(slot.day.occasions, categories).length > 0}<span class="dot occ"></span>{/if}
              {#if (taskCounts.get(slot.day.date) ?? 0) > 0}<span class="dot task"></span>{/if}
            </span>
          </button>
        {/if}
      {/each}
    </div>
  {/each}
</div>
<p class="cal-key" aria-hidden="true">
  <span><i class="dot occ"></i> مناسبت</span>
  <span><i class="dot task"></i> وظیفه</span>
</p>

<style>
  .cal-grid {
    container-type: inline-size;
    display: grid;
    gap: 2px;
    padding: 8px;
    border: 1px solid color-mix(in srgb, var(--md-outline-variant) 40%, transparent);
    border-radius: var(--radius-card);
    background: var(--md-surface-container-low);
  }
  .cal-weekdays, .cal-cells { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0; }
  .cal-weekdays span { text-align: center; font: var(--type-label-m); color: var(--md-on-surface-variant); padding-block: 4px; }
  .cal-cell {
    position: relative;
    z-index: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    min-inline-size: 48px;
    min-block-size: 54px;
    padding: 4px 2px;
    border: 0;
    border-radius: var(--radius-chip);
    background: transparent;
    color: var(--md-on-surface);
    font: inherit;
    cursor: pointer;
    touch-action: pan-y;
    transition: color 160ms ease;
  }
  .cal-cell::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 2px;
    border: 1.25px solid transparent;
    border-radius: var(--radius-chip);
    transition: background-color 160ms ease, border-color 160ms ease;
  }
  .cal-corners {
    display: flex;
    justify-content: space-between;
    inline-size: 100%;
    padding-inline: 4px;
    font-size: 0.62rem;
    line-height: 1;
    opacity: 0.8;
    font-variant-numeric: tabular-nums;
  }
  .c-start { font-family: system-ui, sans-serif; }
  .cal-cell.today:not(.selected)::before {
    background: color-mix(in srgb, var(--md-primary-container) 72%, transparent);
    border-color: color-mix(in srgb, var(--md-primary) 75%, transparent);
  }
  .cal-cell.today:not(.selected) { font-weight: 700; }
  .cal-cell.selected {
    color: var(--md-on-primary);
    font-weight: 700;
  }
  .cal-cell.selected::before { background: var(--md-primary); }
  .cal-cell.selected .dot.occ { background: var(--md-on-primary); }
  .cal-cell.selected .dot.task { background: var(--md-secondary-container); }
  .cal-cell.red:not(.selected), .cal-weekdays span.red { color: var(--md-error); }
  .cal-num { font: var(--type-body-l); font-weight: 700; line-height: 1.1; }
  .cal-hol { font-size: 0.56rem; line-height: 1; }
  .cal-dots { display: flex; gap: 3px; min-block-size: 6px; align-items: center; }
  .dot { display: inline-block; }
  .dot.occ { inline-size: 4px; block-size: 4px; border-radius: 999px; background: var(--md-secondary); }
  .dot.task { inline-size: 5px; block-size: 5px; border-radius: 1px; background: var(--md-primary); }
  .cal-key { margin: 8px 0 0; display: flex; gap: 16px; justify-content: center; font: var(--type-label-m); color: var(--md-on-surface-variant); }
  .cal-key span { display: inline-flex; align-items: center; gap: 5px; }
  @container (max-width: 335px) {
    .cal-weekdays, .cal-pad { display: none; }
    .cal-cells { grid-template-columns: 1fr; gap: 2px; }
    .cal-cell { flex-direction: row; justify-content: space-between; min-block-size: 48px; padding-inline: 12px; gap: 8px; }
    .cal-corners { inline-size: auto; gap: 8px; order: 2; }
    .cal-num { order: 0; }
    .cal-hol { order: 1; }
    .cal-dots { order: 3; }
  }
</style>
