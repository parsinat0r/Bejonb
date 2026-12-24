<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { IsoDate } from '../../lib/domain/model';
  import Pressable from '../../lib/ui/Pressable.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, date, returnFocus, onsave, onclose }: {
    open: boolean;
    date: IsoDate;
    returnFocus: HTMLElement | null;
    onsave: (title: string, date: IsoDate) => Promise<void>;
    onclose: () => void;
  } = $props();

  let title = $state('');
  let error = $state('');
  let saving = $state(false);

  $effect(() => {
    if (!open) {
      title = '';
      error = '';
    }
  });

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const text = title.trim();
    if (!text || saving) return;
    saving = true;
    error = '';
    try {
      await onsave(text, date);
      onclose();
    } catch {
      error = 'ذخیره نشد. دوباره تلاش کن.';
    } finally {
      saving = false;
    }
  }
</script>

<Sheet {open} {returnFocus} title="افزودن وظیفه" onclose={() => { if (!saving) onclose(); }}>
  <form onsubmit={submit}>
    <p>{formatJalali(date, 'long')}</p>
    <label>عنوان وظیفه
      <input bind:value={title} required enterkeyhint="done" />
    </label>
    {#if error}<p role="alert">{error}</p>{/if}
    <Pressable type="submit" disabled={saving || !title.trim()}>ذخیره</Pressable>
  </form>
</Sheet>

<style>
  form, label {
    display: grid;
    gap: var(--space-3);
  }
  p { margin: 0; }
  input {
    inline-size: 100%;
    min-block-size: var(--target-min);
    padding-inline: var(--space-3);
    border: 1px solid var(--md-outline);
    border-radius: var(--radius-control);
    background: var(--md-surface);
  }
  input:focus-visible { outline: 2px solid var(--md-primary); outline-offset: 2px; }
  [role='alert'] { color: var(--md-error); }
</style>
