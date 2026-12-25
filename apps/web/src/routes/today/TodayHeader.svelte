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
  <div>
    <h2 class="route-heading">{date === today ? 'امروز' : 'در این روز'}</h2>
    <p><time datetime={date}>{formatJalali(date, 'long')}</time>
      <bdi dir="ltr">{formatGregorian(date, 'compact-en')}</bdi></p>
  </div>
  <div class="actions">
    {#if date !== today}
      <button type="button" class="shell-action" onclick={() => onselect(today)}>امروز</button>
    {/if}
    {#if onfreefocus}
      <button type="button" class="shell-action" disabled={busy}
        onclick={(event) => onfreefocus(event.currentTarget)}>تمرکز آزاد</button>
    {/if}
    <button type="button" class="shell-action" aria-label="افزودن وظیفه" disabled={busy}
      onclick={(event) => onadd(event.currentTarget)}><Icon name="plus" size={20} /></button>
  </div>
</header>

<style>
  .today-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2);
  }
  .actions { display: flex; flex-wrap: wrap; gap: var(--space-1); }
  p {
    display: flex;
    flex-wrap: wrap;
    column-gap: var(--space-3);
    margin: 0;
    color: var(--md-on-surface-variant);
    font-size: 0.875rem;
  }
  bdi {
    font-family: system-ui, sans-serif;
    font-variant-numeric: tabular-nums;
  }

</style>
