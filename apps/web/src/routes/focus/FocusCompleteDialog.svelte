<script lang="ts">
  import { recordedMinutes, type FocusRecord } from '../../lib/domain/engine/focus-timer';
  import { toPersianDigits } from '../../lib/domain/text/digits';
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
    <p class="done-title">{record.title}</p>
    <p class="done-time">{toPersianDigits(minutes)} دقیقه مطالعه ثبت شد.</p>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button type="button" class="done-close" disabled={busy} onclick={onclose}>بستن</button>
  </div>
</Sheet>

<style>
  .done-body { display: grid; gap: var(--space-3); padding-block-end: var(--space-4); }
  .done-title { margin: 0; font-weight: 700; }
  .done-time { margin: 0; color: var(--md-on-surface-variant); }
  .error { margin: 0; color: var(--md-error); }
  .done-close {
    min-block-size: var(--target-min);
    border: none;
    border-radius: 999px;
    background: var(--md-primary);
    color: var(--md-on-primary);
    font: inherit;
    font-weight: 700;
  }
</style>
