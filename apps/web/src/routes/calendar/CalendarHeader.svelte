<script lang="ts">
  import type { CalendarSystem } from '../../lib/domain/date/month-model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Icon from '../../lib/ui/Icon.svelte';
  import PageHeader from '../../lib/ui/PageHeader.svelte';

  let { system, year, month, isAway = false, onsystem, onshift, ontoday, onexport }: {
    system: CalendarSystem;
    year: number;
    month: number;
    isAway?: boolean;
    onsystem: (system: CalendarSystem) => void;
    onshift: (delta: number) => void;
    ontoday: () => void;
    onexport: (trigger: HTMLElement) => void;
  } = $props();

  const systemLabels: Record<CalendarSystem, string> = {
    jalali: 'شمسی',
    gregorian: 'میلادی',
    hijri: 'قمری',
  };

  const monthNames: Record<CalendarSystem, readonly string[]> = {
    jalali: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'],
    gregorian: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    hijri: ['محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذی‌القعده', 'ذی‌الحجه'],
  };

  const heading = $derived(
    system === 'gregorian'
      ? `${monthNames.gregorian[month - 1]} ${year}`
      : `${monthNames[system][month - 1]} ${toPersianDigits(year)}`,
  );
</script>

<div class="cal-head">
  <PageHeader>
    <h2 class="route-heading">تقویم</h2>
    {#snippet actions()}
      {#if isAway}
        <button type="button" class="ph-btn ph-pill" onclick={ontoday}>
          <Icon name="today" size={16} />
          <span>امروز</span>
        </button>
      {/if}
    {/snippet}
  </PageHeader>

  <div class="cal-tools">
    <button type="button" class="cal-chip" aria-label="خروجی .ics" onclick={(event) => onexport(event.currentTarget)}>
      <Icon name="download" size={16} />
      <span>خروجی <span dir="ltr">.ics</span></span>
    </button>
  </div>

  <div class="cal-systems" role="group" aria-label="نظام تقویم">
    {#each (['jalali', 'gregorian', 'hijri'] as const) as item (item)}
      <button type="button" class="seg-btn" aria-pressed={system === item} onclick={() => onsystem(item)}>
        {#if system === item}<Icon name="check" size={15} />{/if}
        <span>{systemLabels[item]}</span>
      </button>
    {/each}
  </div>

  <div class="cal-nav">
    <button type="button" class="nav-disc" aria-label="ماه قبل" onclick={() => onshift(-1)}>
      <Icon name="chevron-right" size={20} />
    </button>
    <p class="cal-month" dir={system === 'gregorian' ? 'ltr' : 'rtl'}>{heading}</p>
    <button type="button" class="nav-disc" aria-label="ماه بعد" onclick={() => onshift(1)}>
      <Icon name="chevron-left" size={20} />
    </button>
  </div>
</div>

<style>
  .cal-head { display: grid; gap: 10px; }
  .cal-tools { display: flex; justify-content: flex-end; gap: 6px; }
  .cal-chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-block-size: var(--target-min);
    padding-inline: 12px;
    border: 0;
    border-radius: 999px;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .cal-systems {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    border: 1px solid var(--md-outline);
    border-radius: 999px;
    overflow: hidden;
  }
  .seg-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-block-size: var(--target-min);
    border: 0;
    background: transparent;
    color: var(--md-on-surface);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .seg-btn + .seg-btn { border-inline-start: 1px solid var(--md-outline); }
  .seg-btn[aria-pressed='true'] {
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
  }
  .cal-nav {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .cal-month { margin: 0; font: var(--type-title-l); font-weight: 700; flex: 1; text-align: center; white-space: nowrap; }
  .nav-disc {
    display: grid;
    place-items: center;
    min-inline-size: 48px;
    min-block-size: 48px;
    border: 0;
    border-radius: 50%;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    cursor: pointer;
  }
</style>
