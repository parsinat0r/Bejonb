<script lang="ts">
  import type { CalendarSystem } from '../../lib/domain/date/month-model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Icon from '../../lib/ui/Icon.svelte';

  let { system, year, month, onsystem, onshift, ontoday, onexport }: {
    system: CalendarSystem;
    year: number;
    month: number;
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

<header class="cal-head">
  <div class="cal-title-row">
    <h2 class="route-heading">تقویم</h2>
    <div class="cal-systems" role="group" aria-label="نظام تقویم">
      {#each (['jalali', 'gregorian', 'hijri'] as const) as item (item)}
        <button type="button" class="cal-pill" aria-pressed={system === item} onclick={() => onsystem(item)}>
          {systemLabels[item]}
        </button>
      {/each}
    </div>
  </div>

  <div class="cal-nav">
    <button type="button" class="shell-action" aria-label="ماه قبل" onclick={() => onshift(-1)}>
      <Icon name="chevron-right" />
    </button>
    <p class="cal-month" dir={system === 'gregorian' ? 'ltr' : 'rtl'}>{heading}</p>
    <button type="button" class="shell-action" aria-label="ماه بعد" onclick={() => onshift(1)}>
      <Icon name="chevron-left" />
    </button>
    <button type="button" class="cal-pill" onclick={ontoday}>امروز</button>
    <button type="button" class="cal-pill" onclick={(event) => onexport(event.currentTarget)}>خروجی .ics</button>
  </div>
</header>

<style>
  .cal-head { display: grid; gap: var(--space-2); }
  .cal-title-row, .cal-nav { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); flex-wrap: wrap; }
  .cal-systems { display: flex; gap: var(--space-1); }
  .cal-month { margin: 0; font-weight: 700; font-size: 1.05rem; flex: 1; text-align: center; }
  .cal-pill {
    min-block-size: var(--target-min);
    padding-inline: var(--space-3);
    border: 1px solid var(--md-outline-variant);
    border-radius: 999px;
    background: var(--md-surface-container);
    color: var(--md-on-surface);
    font: inherit;
    font-size: 0.85rem;
  }
  .cal-pill[aria-pressed='true'] {
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    border-color: var(--md-primary);
  }
</style>
