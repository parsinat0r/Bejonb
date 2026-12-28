<script lang="ts">
  import { bidiIsolate } from '../../lib/domain/text/bidi';
  import { formatDuration } from '../../lib/domain/text/duration';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Icon from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import type { StudyItem } from '../../lib/domain/model';
  import type { TodayOccurrence } from './today-selectors';

  let { open, row, groupName = 'عمومی', busy = false, returnFocus, onedit, ontoggle, onmove, ondelete, onselect, onclose }: {
    open: boolean;
    row: TodayOccurrence;
    groupName?: string;
    busy?: boolean;
    returnFocus: HTMLElement | null;
    onedit: (trigger: HTMLElement, item: StudyItem) => void;
    ontoggle: (row: TodayOccurrence) => void;
    onmove: (trigger: HTMLElement) => void;
    ondelete: (trigger: HTMLElement) => void;
    onselect?: () => void;
    onclose: () => void;
  } = $props();

  const toggleLabel = $derived(row.done ? 'بازگرداندن به انجام‌نشده' : 'تکمیل وظیفه');
</script>

<Sheet {open} fit title="جزئیات وظیفه" {returnFocus} {onclose}>
  <div class="details-body">
    <div class="details-head">
      <h3>{bidiIsolate(row.item.title)}</h3>
      <p class="details-meta">
        <bdi>{groupName}</bdi> · {formatDuration(row.item.estimatedMinutes)}{#if row.item.scheduledTime} · {toPersianDigits(row.item.scheduledTime)}{/if}
      </p>
      {#if row.item.notes}
        <p class="details-notes">{row.item.notes}</p>
      {/if}
    </div>

    <div class="details-actions">
      <button type="button" class="det-btn primary" disabled={busy} onclick={() => { onclose(); ontoggle(row); }}>
        <Icon name={row.done ? 'radio-unchecked' : 'check-circle'} size={20} />
        <span>{toggleLabel}</span>
      </button>
      <button type="button" class="det-btn" disabled={busy} onclick={(e) => { onclose(); onedit(e.currentTarget, row.item); }}>
        <Icon name="edit" size={20} />
        <span>ویرایش</span>
      </button>
      <button type="button" class="det-btn" disabled={busy} onclick={(e) => { onclose(); onmove(e.currentTarget); }}>
        <Icon name="calendar" size={20} />
        <span>انتقال به روز بعد</span>
      </button>
      {#if onselect}
        <button type="button" class="det-btn" disabled={busy} onclick={() => { onclose(); onselect(); }}>
          <Icon name="plus" size={20} />
          <span>انتخاب وظیفه</span>
        </button>
      {/if}
      <button type="button" class="det-btn danger" disabled={busy} onclick={(e) => { onclose(); ondelete(e.currentTarget); }}>
        <Icon name="trash" size={20} />
        <span>حذف وظیفه</span>
      </button>
    </div>
  </div>
</Sheet>

<style>
  .details-body { display: grid; gap: 16px; padding-block-end: 16px; }
  .details-head { display: grid; gap: 4px; }
  h3 { margin: 0; font: var(--type-title-l); color: var(--md-on-surface); overflow-wrap: anywhere; }
  .details-meta { margin: 0; font: var(--type-body-m); color: var(--md-on-surface-variant); }
  .details-notes { margin: 4px 0 0; font: var(--type-body-m); color: var(--md-on-surface); white-space: pre-wrap; }
  .details-actions { display: grid; gap: 6px; }
  .det-btn {
    display: flex;
    align-items: center;
    gap: 10px;
    min-block-size: var(--target-min);
    padding-inline: 14px;
    border: 0;
    border-radius: var(--radius-control);
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    font: var(--type-label-l);
    text-align: start;
    cursor: pointer;
  }
  .det-btn.primary { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .det-btn.danger { color: var(--md-error); }
</style>
