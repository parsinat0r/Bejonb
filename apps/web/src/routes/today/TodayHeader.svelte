<script lang="ts">
  import { formatGregorian } from '../../lib/domain/date/gregorian';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import Icon from '../../lib/ui/Icon.svelte';

  let { date, today, onselect, onadd, onfreefocus, busy }: {
    date: IsoDate; today: IsoDate; onselect: (date: IsoDate) => void;
    onadd: (trigger: HTMLElement) => void; onfreefocus?: (trigger: HTMLElement) => void; busy: boolean;
  } = $props();
</script>

<header class="today-header">
  <div class="title-col">
    <h2 class="route-heading">{date === today ? 'امروز' : 'در این روز'}</h2>
    <p><time datetime={date}>{formatJalali(date, 'long')}</time>
      <bdi dir="ltr">{formatGregorian(date, 'compact-en')}</bdi></p>
  </div>
  <div class="actions">
    {#if date !== today}
      <button type="button" class="today-chip" onclick={() => onselect(today)}>
        <Icon name="today" size={18} />
        <span>امروز</span>
      </button>
    {/if}
    {#if onfreefocus}
      <button type="button" class="icon-chip" aria-label="تمرکز آزاد" disabled={busy}
        onclick={(event) => onfreefocus(event.currentTarget)}>
        <Icon name="timer" size={20} />
      </button>
    {/if}
  </div>
</header>

<style>
  .today-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2);
    min-block-size: 48px;
  }
  .title-col { min-inline-size: 0; }
  .actions { display: flex; align-items: center; gap: 4px; flex: none; }
  p {
    display: flex;
    flex-wrap: wrap;
    column-gap: var(--space-2);
    margin: 0;
    color: var(--md-on-surface-variant);
    font: var(--type-body-m);
  }
  bdi {
    font-family: system-ui, sans-serif;
    font-variant-numeric: tabular-nums;
  }
  .today-chip,
  .icon-chip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-inline-size: 48px;
    min-block-size: 48px;
    border: 0;
    border-radius: 999px;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    font: var(--type-label-l);
    padding-inline: 12px;
  }
  .icon-chip {
    padding-inline: 0;
    background: transparent;
    color: var(--md-on-surface-variant);
  }
  .today-chip:focus-visible,
  .icon-chip:focus-visible {
    outline: 2px solid var(--md-primary);
    outline-offset: 2px;
  }
</style>
