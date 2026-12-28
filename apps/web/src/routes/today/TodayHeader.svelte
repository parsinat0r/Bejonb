<script lang="ts">
  import { formatGregorian } from '../../lib/domain/date/gregorian';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import Icon from '../../lib/ui/Icon.svelte';
  import PageHeader from '../../lib/ui/PageHeader.svelte';

  let { date, today, onselect, onadd: _onadd, onfreefocus, onai, onsettings, busy }: {
    date: IsoDate; today: IsoDate; onselect: (date: IsoDate) => void;
    onadd: (trigger: HTMLElement) => void; onfreefocus?: (trigger: HTMLElement) => void;
    onai?: (trigger: HTMLElement) => void;
    onsettings?: (trigger: HTMLElement) => void; busy: boolean;
  } = $props();
</script>

<PageHeader>
  <h1 class="sr-only">بجنب</h1>
  <h2 class="date-title">
    <time datetime={date}>{formatJalali(date, 'long')}</time>
  </h2>
  <p class="greg-line"><bdi dir="ltr">{formatGregorian(date, 'compact-en')}</bdi></p>
  {#snippet actions()}
    {#if date !== today}
      <button type="button" class="ph-btn ph-pill" onclick={() => onselect(today)}>
        <Icon name="today" size={18} />
        <span>امروز</span>
      </button>
    {/if}
    {#if onfreefocus}
      <button type="button" class="ph-btn" aria-label="تمرکز آزاد" disabled={busy}
        onclick={(event) => onfreefocus(event.currentTarget)}>
        <Icon name="timer" size={20} />
      </button>
    {/if}
    {#if onai}
      <button type="button" class="ph-btn" data-tour="today-ai" aria-label="دستیار هوش مصنوعی"
        onclick={(event) => onai(event.currentTarget)}>
        <Icon name="sparkles" size={20} />
      </button>
    {/if}
    {#if onsettings}
      <button type="button" class="ph-btn" data-tour="gear" aria-label="تنظیمات"
        onclick={(event) => onsettings(event.currentTarget)}>
        <Icon name="settings" size={22} />
      </button>
    {/if}
  {/snippet}
</PageHeader>

<style>
  .sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .date-title {
    font-size: 24px;
    line-height: 32px;
    font-weight: 700;
  }
  @media (max-width: 340px) {
    .date-title { font-size: 22px; line-height: 30px; }
  }
  .greg-line {
    margin: 0;
    color: var(--md-on-surface-variant);
    font-size: 13px;
    line-height: 20px;
  }
  .greg-line bdi {
    font-family: system-ui, sans-serif;
    font-variant-numeric: tabular-nums;
  }
</style>
