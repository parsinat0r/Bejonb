<script lang="ts">
  import type { Snippet } from 'svelte';
  import { weekdayIso } from '../../lib/domain/date/gregorian';
  import { formatJalali, jalaliParts } from '../../lib/domain/date/jalali';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';
  import type { IsoDate } from '../../lib/domain/model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { planView, type PlanDayGroup } from '../../lib/state/plan-view.svelte';
  import PlanDayHeader from './PlanDayHeader.svelte';

  let { groups, row, onadd, oncap }: {
    groups: PlanDayGroup[];
    row: Snippet<[PlannedOccurrence]>;
    onadd: (trigger: HTMLElement, date: IsoDate) => void;
    oncap: (trigger: HTMLElement, group: PlanDayGroup) => void;
  } = $props();

  const weekdays = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
  const leading = $derived(groups.length ? (weekdayIso(groups[0]!.date) + 1) % 7 : 0);
  const selectedGroup = $derived(
    groups.find((g) => g.date === planView.selectedDate) ?? groups[0] ?? null,
  );
  const weeks = $derived.by(() => {
    const slots: Array<{ kind: 'pad'; key: string } | { kind: 'day'; group: PlanDayGroup }> = [
      ...Array.from({ length: leading }, (_, i) => ({ kind: 'pad' as const, key: `p-${i}` })),
      ...groups.map((group) => ({ kind: 'day' as const, group })),
    ];
    const rows: typeof slots[] = [];
    for (let i = 0; i < slots.length; i += 7) rows.push(slots.slice(i, i + 7));
    return rows;
  });
</script>

<section class="plan-cal" aria-label="تقویم برنامه">
  <div class="cal-card" role="grid" aria-label="جدول ماه برنامه">
    <div class="cal-row weekdays" role="row">
      {#each weekdays as label, i (i)}
        <span role="columnheader" class={i === 6 ? 'fri' : ''}>{label}</span>
      {/each}
    </div>
    {#each weeks as week, w (w)}
      <div class="cal-row" role="row">
        {#each week as slot (slot.kind === 'pad' ? slot.key : slot.group.date)}
          {#if slot.kind === 'pad'}
            <span class="cal-pad" aria-hidden="true"></span>
          {:else}
            {const g = $derived(slot.group)}
            {const loadRatio = $derived(g.snapshot.capMinutes > 0 ? Math.min(1, g.snapshot.plannedMinutes / g.snapshot.capMinutes) : (g.snapshot.plannedMinutes > 0 ? 1 : 0))}
            {const over = $derived(g.snapshot.plannedMinutes > g.snapshot.capMinutes)}
            <button
              type="button"
              role="gridcell"
              data-plan-day={g.date}
              aria-selected={g.date === planView.selectedDate}
              aria-current={g.date === planView.today ? 'date' : undefined}
              aria-label={`${formatJalali(g.date, 'long')}، ${toPersianDigits(g.rows.length)} وظیفه`}
              class={[
                'day-cell',
                {
                  selected: g.date === planView.selectedDate,
                  today: g.date === planView.today,
                  over,
                },
              ]}
              onclick={() => planView.setDate(g.date)}
            >
              <span class="day-num tabular-time">{toPersianDigits(jalaliParts(g.date).day)}</span>
              <span class="day-count tabular-time">{g.rows.length > 0 ? toPersianDigits(g.rows.length) : ''}</span>
              <span class="load-track" aria-hidden="true">
                {#if loadRatio > 0}
                  <span class={over ? 'load-fill is-over' : 'load-fill'} style:transform={`scaleX(${loadRatio})`}></span>
                {/if}
              </span>
            </button>
          {/if}
        {/each}
      </div>
    {/each}
  </div>

  {#if selectedGroup}
    <div class="selected-agenda">
      <PlanDayHeader
        snapshot={selectedGroup.snapshot}
        onadd={(trigger) => onadd(trigger, selectedGroup.date)}
        oncap={(trigger) => oncap(trigger, selectedGroup)}
      />
      {#if selectedGroup.rows.length}
        <ul>
          {#each selectedGroup.rows as item (item.item.id + '|' + item.occurrenceKey)}
            {@render row(item)}
          {/each}
        </ul>
      {:else}
        <p class="empty-day">برای این روز وظیفه‌ای ثبت نشده.</p>
      {/if}
    </div>
  {/if}
</section>

<style>
  .plan-cal { display: grid; gap: 12px; }
  .cal-card {
    display: grid;
    gap: 4px;
    padding: 10px;
    border-radius: var(--radius-card);
    background: var(--md-surface-container-low);
  }
  .cal-row {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 3px;
  }
  .weekdays span {
    text-align: center;
    font: var(--type-label-s);
    color: var(--md-on-surface-variant);
    padding-block: 4px;
  }
  .weekdays span.fri { color: var(--md-error); }
  .day-cell {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 2px;
    min-block-size: 52px;
    padding: 4px 2px;
    border: 1.5px solid transparent;
    border-radius: var(--radius-chip);
    background: transparent;
    color: var(--md-on-surface);
    cursor: pointer;
  }
  .day-cell.today:not(.selected) {
    border-color: var(--md-primary);
    background: color-mix(in srgb, var(--md-primary-container) 45%, transparent);
  }
  .day-cell.selected {
    background: var(--md-primary);
    color: var(--md-on-primary);
  }
  .day-num { font: var(--type-label-l); font-weight: 600; line-height: 1.1; }
  .day-count { font: var(--type-label-s); min-block-size: 12px; opacity: 0.85; line-height: 1; }
  .load-track {
    inline-size: 76%;
    block-size: 3px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--md-on-surface) 10%, transparent);
    overflow: hidden;
  }
  .load-fill {
    display: block;
    inline-size: 100%;
    block-size: 100%;
    background: var(--md-primary);
    transform-origin: right center;
  }
  .day-cell.selected .load-fill { background: var(--md-on-primary); }
  .load-fill.is-over { background: var(--md-error); }
  .selected-agenda {
    display: grid;
    gap: 8px;
    padding: 12px;
    border-radius: var(--radius-card);
    background: var(--md-surface-container-low);
  }
  .selected-agenda ul { margin: 0; padding: 0; display: grid; gap: 2px; list-style: none; }
  .empty-day { margin: 0; font: var(--type-body-m); color: var(--md-on-surface-variant); }
</style>
