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

  function ariaLabel(day: CalendarDay, occasionCount: number, taskCount: number): string {
    const parts = [formatJalali(day.date, 'long'), formatGregorian(day.date, 'compact-en'), formatHijri(day.date)];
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
    requestAnimationFrame(() => {
      gridEl?.querySelector<HTMLButtonElement>(`[data-date="${target.date}"]`)?.focus();
    });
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
            aria-current={slot.day.isToday ? 'date' : undefined}
            aria-selected={slot.day.date === selectedDate}
            aria-label={ariaLabel(slot.day, filterOccasions(slot.day.occasions, categories).length, taskCounts.get(slot.day.date) ?? 0)}
            tabindex={slot.day.date === focusDate ? 0 : -1}
            onclick={(event) => {
              rovingDate = slot.day.date;
              onselect(slot.day.date, event.currentTarget);
            }}
            onkeydown={(event) => onKeydown(event, slot.index)}
          >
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
  .cal-grid { display: grid; gap: var(--space-1); }
  .cal-weekdays, .cal-cells { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.125rem; }
  .cal-weekdays span { text-align: center; font-size: 0.78rem; color: var(--md-on-surface-variant); padding-block: 0.25rem; }
  .cal-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.1rem;
    min-block-size: 3rem;
    padding: 0.2rem;
    border: 1px solid transparent;
    border-radius: var(--radius-control);
    background: var(--md-surface-container-low);
    color: var(--md-on-surface);
    font: inherit;
    touch-action: pan-y;
  }
  .cal-cell.today { border-color: var(--md-primary); font-weight: 700; }
  .cal-cell.selected { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .cal-cell.red, .cal-weekdays span.red { color: var(--md-error); }
  .cal-num { font-size: 0.95rem; line-height: 1.1; }
  .cal-hol { font-size: 0.58rem; line-height: 1; }
  .cal-dots { display: flex; gap: 0.2rem; min-block-size: 0.35rem; }
  .dot { display: inline-block; inline-size: 0.34rem; block-size: 0.34rem; }
  .dot.occ { border-radius: 999px; background: var(--md-secondary); }
  .dot.task { border-radius: 1px; background: var(--md-primary); }
  .cal-key { margin: var(--space-1) 0 0; display: flex; gap: var(--space-4); justify-content: center; font-size: 0.78rem; color: var(--md-on-surface-variant); }
  .cal-key span { display: inline-flex; align-items: center; gap: var(--space-1); }
</style>
