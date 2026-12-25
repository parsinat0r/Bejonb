<script lang="ts">
  import { formatGregorian } from '../../lib/domain/date/gregorian';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import Icon from '../../lib/ui/Icon.svelte';

  let { date, today, onselect, onadd, onfreefocus, onsettings, busy }: {
    date: IsoDate; today: IsoDate; onselect: (date: IsoDate) => void;
    onadd: (trigger: HTMLElement) => void; onfreefocus?: (trigger: HTMLElement) => void;
    onsettings?: (trigger: HTMLElement) => void; busy: boolean;
  } = $props();
</script>

<header class="today-header">
  <div class="brand-date">
    <img class="brand-mark" src="/icons/logo-128.webp" alt="" width="24" height="24" />
    <div class="title-col">
      <div class="headline-row">
        <h1 class="sr-only">بجنب</h1>
        <h2 class="date-title">
          <time datetime={date}>{formatJalali(date, 'long')}</time>
        </h2>
      </div>
      <p class="greg-line"><bdi dir="ltr">{formatGregorian(date, 'compact-en')}</bdi></p>
    </div>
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
    {#if onsettings}
      <button type="button" class="icon-chip" aria-label="تنظیمات"
        onclick={(event) => onsettings(event.currentTarget)}>
        <Icon name="settings" size={22} />
      </button>
    {/if}
  </div>
</header>

<style>
  .today-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    min-block-size: 52px;
    padding-block: 4px;
  }
  .brand-date {
    display: flex;
    align-items: center;
    gap: 10px;
    min-inline-size: 0;
  }
  .brand-mark {
    display: block;
    flex: none;
    inline-size: 24px;
    block-size: 24px;
    object-fit: contain;
    -webkit-user-drag: none;
  }
  .title-col { min-inline-size: 0; display: grid; gap: 1px; }
  .headline-row { display: flex; align-items: baseline; gap: 6px; }
  .sr-only {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  .date-title {
    margin: 0;
    font: var(--type-title-l);
    color: var(--md-on-background);
    line-height: 1.25;
  }
  .greg-line {
    margin: 0;
    color: var(--md-on-surface-variant);
    font: var(--type-label-m);
    line-height: 1.2;
  }
  .greg-line bdi {
    font-family: system-ui, sans-serif;
    font-variant-numeric: tabular-nums;
  }
  .actions { display: flex; align-items: center; gap: 2px; flex: none; }
  .today-chip,
  .icon-chip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-inline-size: 48px;
    min-block-size: 48px;
    border: 0;
    border-radius: 999px;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    font: var(--type-label-m);
    padding-inline: 10px;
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
