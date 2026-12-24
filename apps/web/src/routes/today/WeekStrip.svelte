<script lang="ts">
  import { addDays, weekDates } from '../../lib/domain/date/gregorian';
  import { formatJalali, jalaliParts } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Icon from '../../lib/ui/Icon.svelte';

  let { date, today, onselect, hasTasks }: {
    date: IsoDate; today: IsoDate; onselect: (date: IsoDate) => void; hasTasks: (date: IsoDate) => boolean;
  } = $props();
  const labels = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
</script>

<nav class="week-strip" aria-label="هفته">
  <div class="week-navigation">
    <button type="button" class="shell-action" aria-label="هفته قبل" onclick={() => onselect(addDays(date, -7))}>
      <Icon name="chevron-right" size={20} />
    </button>
    <span>{formatJalali(date, 'short')}</span>
    <button type="button" class="shell-action" aria-label="هفته بعد" onclick={() => onselect(addDays(date, 7))}>
      <Icon name="chevron-left" size={20} />
    </button>
  </div>
  <div class="week-days">
    {#each weekDates(date) as day, index (day)}
      <button type="button" data-week-date={day} aria-label={formatJalali(day, 'long')}
        aria-pressed={day === date} aria-current={day === today ? 'date' : undefined}
        onclick={() => onselect(day)}>
        <span aria-hidden="true">{labels[index]}</span>
        <span aria-hidden="true">{toPersianDigits(jalaliParts(day).day)}</span>
        <span class={['marker', { marked: hasTasks(day) }]} aria-hidden="true"></span>
      </button>
    {/each}
  </div>
</nav>

<style>
  .week-navigation {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2);
    padding-inline: var(--space-1);
  }
  .week-days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }
  .week-days button {
    display: grid;
    justify-items: center;
    align-content: center;
    min-block-size: var(--target-min);
    padding: var(--space-1) 0;
    border: 0;
    border-radius: var(--radius-chip);
    background: transparent;
    font-size: 0.9rem;
  }
  .week-days button[aria-pressed='true'] {
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
  }
  .week-days button:focus-visible {
    outline: 2px solid var(--md-primary);
    outline-offset: -2px;
  }
  .marker {
    inline-size: 4px;
    block-size: 4px;
    border-radius: 50%;
  }
  .marked { background: currentColor; }
</style>
