<script lang="ts">
  import { todayIso } from '../../lib/domain/date/gregorian';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import { dayIcsEvents } from '../../lib/services/day-events';
  import { buildDayIcs, shareOrDownloadIcs, validIcsEvents } from '../../lib/services/ics';
  import { app } from '../../lib/state/app.svelte';
  import { calendarView } from '../../lib/state/calendar-view.svelte';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import JalaliDialog from '../today/JalaliDialog.svelte';

  let { open, timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone, returnFocus, onclose }: {
    open: boolean;
    timeZone?: string;
    returnFocus: HTMLElement | null;
    onclose: () => void;
  } = $props();

  let draftDate = $state<IsoDate>(calendarView.selectedDate);
  let pickerOpen = $state(false);
  let pickerTrigger = $state<HTMLElement | null>(null);
  let status = $state('');
  let failed = $state(false);
  let exporting = $state(false);

  const today = $derived(todayIso());
  const events = $derived(dayIcsEvents({
    plan: app.activePlan,
    items: app.items,
    completions: app.completions,
    overrides: Object.values(app.dayOverrides),
    today,
  }, draftDate));
  const exportable = $derived(validIcsEvents(events, timeZone));
  const filename = $derived(`bejonb-${draftDate}.ics`);

  $effect(() => {
    if (open) {
      draftDate = calendarView.selectedDate;
      pickerOpen = false;
      status = '';
      failed = false;
      exporting = false;
    }
  });

  async function runExport() {
    if (exportable.length === 0 || exporting) return;
    exporting = true;
    failed = false;
    try {
      const text = buildDayIcs(exportable, 'بجنب', new Date(), timeZone);
      const result = await shareOrDownloadIcs(filename, text);
      if (result === 'shared') status = 'فایل تقویم به اشتراک گذاشته شد.';
      else if (result === 'downloaded') status = `فایل ${filename} دانلود شد.`;
      else status = 'اشتراک‌گذاری لغو شد.';
    } catch {
      failed = true;
      status = 'خروجی فایل تقویم ساخته نشد. دوباره تلاش کن.';
    } finally {
      exporting = false;
    }
  }
</script>

<Sheet {open} fit title="فایل تقویم" {returnFocus} {onclose}>
  <div class="sync-body">
    <div class="sync-date-row">
      <p class="sync-note"><bdi>{formatJalali(draftDate, 'long')}</bdi></p>
      <button type="button" class="change-date" onclick={(e) => { pickerTrigger = e.currentTarget; pickerOpen = true; }}>تغییر روز</button>
    </div>

    {#if exportable.length === 0}
      <p class="sync-empty">برای این روز وظیفه‌ای برای خروجی نداری.</p>
    {:else}
      <p class="sync-count">{toPersianDigits(exportable.length)} وظیفه آماده‌ست · <code dir="ltr">{filename}</code></p>
    {/if}

    <button type="button" class="sync-action" disabled={exportable.length === 0 || exporting} onclick={runExport}>
      دریافت فایل تقویم
    </button>

    {#if status}
      <p class={['sync-status', { error: failed }]} role={failed ? 'alert' : 'status'}>{status}</p>
    {/if}
  </div>
</Sheet>

<Sheet open={pickerOpen} fit title="انتخاب تاریخ" returnFocus={pickerTrigger} onclose={() => { pickerOpen = false; }}>
  <JalaliDialog value={draftDate} {today} required onpick={(d) => { if (d) draftDate = d; pickerOpen = false; }} />
</Sheet>

<style>
  .sync-body { display: grid; gap: var(--space-3); padding-block-end: var(--space-4); }
  .sync-date-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .sync-note, .sync-empty, .sync-count, .sync-status { margin: 0; font-size: 0.9rem; }
  .sync-note { font-weight: 600; color: var(--md-on-surface); }
  .sync-empty { color: var(--md-on-surface-variant); }
  .sync-status.error { color: var(--md-error); }
  .change-date {
    min-block-size: var(--target-min);
    padding-inline: 14px;
    border: 1px solid var(--md-outline-variant);
    border-radius: 999px;
    background: transparent;
    color: var(--md-on-surface);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .sync-action {
    min-block-size: var(--target-min);
    padding-inline: var(--space-4);
    border: none;
    border-radius: 999px;
    background: var(--md-primary);
    color: var(--md-on-primary);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  .sync-action:disabled { opacity: 0.45; cursor: default; }
</style>
