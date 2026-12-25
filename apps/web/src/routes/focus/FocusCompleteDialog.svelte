<script lang="ts">
  import { recordedMinutes, type FocusRecord } from '../../lib/domain/engine/focus-timer';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Icon from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, record, busy, error, onclose }: {
    open: boolean;
    record: FocusRecord;
    busy: boolean;
    error: string;
    onclose: () => void;
  } = $props();

  const minutes = $derived(recordedMinutes(record));
</script>

<Sheet {open} title="جلسه تمرکز تمام شد" returnFocus={null} onclose={onclose}>
  <div class="done-body">
    <span class="done-badge" aria-hidden="true"><Icon name="check-circle" size={32} /></span>
    <p class="done-title">{record.title}</p>
    <p class="done-time tabular-time">{toPersianDigits(minutes)} دقیقه مطالعه ثبت شد.</p>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button type="button" class="done-close" disabled={busy} onclick={onclose}>بستن</button>
  </div>
</Sheet>

<style>
  .done-body { display: grid; justify-items: center; gap: 12px; padding-block-end: 16px; text-align: center; }
  .done-badge { inline-size: 64px; block-size: 64px; display: grid; place-items: center; border-radius: 50%; background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .done-title { margin: 0; font: var(--type-title-m); }
  .done-time { margin: 0; font: var(--type-body-m); color: var(--md-on-surface-variant); }
  .error { margin: 0; color: var(--md-error); font: var(--type-body-s); }
  .done-close {
    inline-size: 100%;
    min-block-size: 48px;
    border: none;
    border-radius: 999px;
    background: var(--md-primary);
    color: var(--md-on-primary);
    font: var(--type-label-l);
    font-weight: 700;
  }
</style>
