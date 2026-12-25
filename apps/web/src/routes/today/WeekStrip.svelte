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
    <button type="button" class="nav-arrow" aria-label="هفته قبل" onclick={() => onselect(addDays(date, -7))}>
      <Icon name="chevron-right" size={20} />
    </button>
    {#if date !== today}
      <button type="button" class="week-label-btn" onclick={() => onselect(today)}>امروز</button>
    {:else}
      <span class="week-label">این هفته</span>
    {/if}
    <button type="button" class="nav-arrow" aria-label="هفته بعد" onclick={() => onselect(addDays(date, 7))}>
      <Icon name="chevron-left" size={20} />
    </button>
  </div>
  <div class="week-days">
    {#each weekDates(date) as day, index (day)}
      <button type="button" data-week-date={day} aria-label={`${labels[index]} ${toPersianDigits(jalaliParts(day).day)}، ${formatJalali(day, 'long')}`}
        aria-pressed={day === date} aria-current={day === today ? 'date' : undefined}
        onclick={() => onselect(day)}>
        <span class="dow" aria-hidden="true">{labels[index]}</span>
        <span class="num" aria-hidden="true">{toPersianDigits(jalaliParts(day).day)}</span>
        <span class={['marker', { marked: hasTasks(day) }]} aria-hidden="true"></span>
      </button>
    {/each}
  </div>
</nav>

<style>
  .week-strip { display: grid; gap: 4px; }
  .week-navigation {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2);
  }
  .week-label { font: var(--type-label-l); color: var(--md-on-surface-variant); }
  .week-label-btn { min-block-size: 36px; padding-inline: 12px; border: 0; border-radius: 999px; background: var(--md-surface-container-high); color: var(--md-primary); font: var(--type-label-l); cursor: pointer; }
  .nav-arrow {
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
  .nav-arrow:focus-visible { outline: 2px solid var(--md-primary); outline-offset: -2px; }
  .week-days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
  }
  .week-days button {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 3px;
    margin-inline: 0;
    min-block-size: 52px;
    padding-block: 4px;
    border: 0;
    border-radius: 18px;
    background: transparent;
    color: var(--md-on-surface);
    cursor: pointer;
    transition: background-color 180ms ease, color 180ms ease;
  }
  .dow { font: var(--type-label-s); opacity: 0.75; }
  .num { font: var(--type-title-s); font-variant-numeric: tabular-nums; }
  .week-days button[aria-current='date']:not([aria-pressed='true']) {
    box-shadow: inset 0 0 0 1.5px var(--md-primary);
  }
  .week-days button[aria-pressed='true'] {
    background: var(--md-primary);
    color: var(--md-on-primary);
  }
  .week-days button:focus-visible {
    outline: 2px solid var(--md-primary);
    outline-offset: -2px;
  }
  .marker {
    inline-size: 6px;
    block-size: 6px;
    border-radius: 50%;
  }
  .marked { background: var(--md-primary); }
  .week-days button[aria-pressed='true'] .marked { background: var(--md-on-primary); }
</style>
