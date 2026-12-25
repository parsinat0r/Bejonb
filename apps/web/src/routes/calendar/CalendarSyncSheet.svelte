<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import { buildDayIcs, shareOrDownloadIcs, validIcsEvents, type IcsEvent } from '../../lib/services/ics';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, date, events, timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone, returnFocus, onclose }: {
    open: boolean;
    date: IsoDate;
    events: readonly IcsEvent[];
    timeZone?: string;
    returnFocus: HTMLElement | null;
    onclose: () => void;
  } = $props();

  let status = $state('');
  let failed = $state(false);
  let exporting = $state(false);
  const exportable = $derived(validIcsEvents(events, timeZone));
  const filename = $derived(`bejonb-${date}.ics`);

  $effect(() => {
    if (open) {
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

<Sheet {open} title="خروجی تقویم (.ics)" {returnFocus} {onclose}>
  <div class="sync-body">
    <p class="sync-note">
      این فایل فقط وظایف همین روز رو داره. (<bdi>{formatJalali(date, 'long')}</bdi> · <code dir="ltr">.ics</code>)
    </p>

    {#if exportable.length === 0}
      <p class="sync-empty">وظیفه قابل خروجی برای این روز ثبت نشده است.</p>
    {:else}
      <p class="sync-count">{toPersianDigits(exportable.length)} وظیفه آماده خروجی (<span dir="ltr">{filename}</span>)</p>
    {/if}

    <button type="button" class="sync-action" disabled={exportable.length === 0 || exporting} onclick={runExport}>
      دریافت فایل .ics
    </button>

    {#if status}
      <p class={['sync-status', { error: failed }]} role={failed ? 'alert' : 'status'}>{status}</p>
    {/if}
  </div>
</Sheet>

<style>
  .sync-body { display: grid; gap: var(--space-3); padding-block-end: var(--space-4); }
  .sync-note, .sync-empty, .sync-count, .sync-status { margin: 0; font-size: 0.9rem; }
  .sync-note, .sync-empty { color: var(--md-on-surface-variant); }
  .sync-status.error { color: var(--md-error); }
  .sync-action {
    min-block-size: 2.75rem;
    padding-inline: var(--space-4);
    border: none;
    border-radius: 999px;
    background: var(--md-primary);
    color: var(--md-on-primary);
    font: inherit;
    font-weight: 600;
  }
  .sync-action:disabled { opacity: 0.45; }
</style>
