<script lang="ts">
  import type { CalendarSystem } from '../../lib/domain/date/month-model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Icon from '../../lib/ui/Icon.svelte';
  import PageHeader from '../../lib/ui/PageHeader.svelte';

  let { system, year, month, isAway = false, onshift, ontoday }: {
    system: CalendarSystem;
    year: number;
    month: number;
    isAway?: boolean;
    onshift: (delta: number) => void;
    ontoday: () => void;
  } = $props();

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
    <h2 class="route-heading" data-tour="calendar-title">تقویم</h2>
    {#snippet actions()}
      {#if isAway}
        <button type="button" class="ph-btn ph-pill" onclick={ontoday}>
          <Icon name="today" size={16} />
          <span>امروز</span>
        </button>
      {/if}
    {/snippet}
  </PageHeader>

  <div class="cal-nav" data-tour="month-nav">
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
