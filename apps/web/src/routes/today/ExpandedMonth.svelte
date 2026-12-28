<script lang="ts">
  import { addDays, weekdayIso } from '../../lib/domain/date/gregorian';
  import { formatJalali, jalaliParts, jalaliToIso, monthLength } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Icon from '../../lib/ui/Icon.svelte';

  let { date, today, onpick, onshift }: {
    date: IsoDate;
    today: IsoDate;
    onpick: (date: IsoDate) => void;
    onshift: (delta: number) => void;
  } = $props();

  const dayLabels = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
  const selected = $derived(jalaliParts(date));
  const monthStart = $derived(jalaliToIso(selected.year, selected.month, 1));
  const leading = $derived((weekdayIso(monthStart) + 1) % 7);
  const days = $derived(Array.from({ length: leading + monthLength(selected.year, selected.month) },
    (_, index) => index < leading ? null : addDays(monthStart, index - leading)));
</script>

<nav class="month-nav" aria-label="ماه">
  <button type="button" class="shell-action" aria-label="ماه قبل" onclick={() => onshift(-1)}>
    <Icon name="chevron-right" size={20} />
  </button>
  <span>{formatJalali(monthStart, 'long')}</span>
  <button type="button" class="shell-action" aria-label="ماه بعد" onclick={() => onshift(1)}>
    <Icon name="chevron-left" size={20} />
  </button>
</nav>
<div class="month-grid">
  {#each dayLabels as day (day)}<span aria-hidden="true">{day}</span>{/each}
  {#each days as day, index (index)}
    {#if day}
      <button type="button" data-month-date={day} aria-label={formatJalali(day, 'long')}
        aria-pressed={day === date} aria-current={day === today ? 'date' : undefined}
        onclick={() => onpick(day)}>
        {toPersianDigits(jalaliParts(day).day)}
      </button>
    {:else}
      <span aria-hidden="true"></span>
    {/if}
  {/each}
</div>

<style>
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
  .month-grid button {
    border: 0;
    background: transparent;
    min-block-size: var(--target-min);
    border-radius: var(--radius-chip);
  }
  .month-grid button[aria-pressed='true'] {
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
  }
  .month-grid button:focus-visible {
    outline: 2px solid var(--md-primary);
    outline-offset: -2px;
  }
</style>
