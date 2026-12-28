<script lang="ts">
  import { untrack } from 'svelte';
  import { newId, type IsoDate } from '../../lib/domain/model';
  import { app } from '../../lib/state/app.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, today, returnFocus, onclose }: {
    open: boolean;
    today: IsoDate;
    returnFocus: HTMLElement | null;
    onclose: () => void;
  } = $props();

  let title = $state('');
  let percentText = $state('');
  let rankText = $state('');
  let error = $state('');
  let saving = $state(false);

  $effect(() => {
    if (!open) return;
    untrack(() => { error = ''; });
  });

  function normalizeNumber(raw: string): string {
    return raw
      .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
      .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replaceAll('٫', '.')
      .replaceAll(',', '.')
      .trim();
  }

  async function save() {
    const repo = app.repository;
    if (!repo || saving) return;
    const cleanTitle = title.trim();
    if (!cleanTitle) { error = 'عنوان آزمون را بنویس.'; return; }
    const scorePercent = Number(normalizeNumber(percentText));
    if (!percentText.trim() || !Number.isFinite(scorePercent) || scorePercent < 0 || scorePercent > 100) {
      error = 'درصد باید عددی بین ۰ تا ۱۰۰ باشد.';
      return;
    }
    const rankNum = rankText.trim() ? Number(normalizeNumber(rankText)) : null;
    if (rankNum !== null && (!Number.isInteger(rankNum) || rankNum < 1)) {
      error = 'رتبه باید یک عدد صحیح مثبت باشد.';
      return;
    }
    saving = true;
    error = '';
    try {
      await repo.saveMockResult({
        id: newId('mock'),
        title: cleanTitle,
        localDate: today,
        scorePercent,
        rank: rankNum,
        source: 'manual',
        updatedAt: Date.now(),
        deletedAt: null,
      });
      title = '';
      percentText = '';
      rankText = '';
      onclose();
    } catch {
      error = 'ذخیره نتیجه آزمون انجام نشد. دوباره تلاش کن.';
    } finally {
      saving = false;
    }
  }
</script>

<Sheet {open} title="ثبت نتیجه آزمون" {returnFocus} {onclose}>
  <form class="form" onsubmit={(e) => { e.preventDefault(); void save(); }}>
    <label>عنوان آزمون
      <input type="text" bind:value={title} placeholder="مثلاً آزمون جامع" />
    </label>
    <label>درصد (۰ تا ۱۰۰)
      <input type="text" inputmode="decimal" bind:value={percentText} placeholder="مثلاً ۷۲٫۵" />
    </label>
    <label>رتبه (اختیاری)
      <input type="text" inputmode="numeric" bind:value={rankText} placeholder="خالی = ثبت نشده" />
    </label>
    {#if error}<p class="err" role="alert">{error}</p>{/if}
    <button type="submit" class="save" disabled={saving}>ذخیره</button>
  </form>
</Sheet>

<style>
  .form { display: grid; gap: var(--space-3); padding-block-end: var(--space-4); }
  label { display: grid; gap: var(--space-1); font-size: 0.9rem; }
  input { min-block-size: var(--target-min); padding-inline: var(--space-3); font: inherit; border-radius: var(--radius-control); border: 1px solid var(--md-outline-variant); background: var(--md-surface-container-low); color: var(--md-on-surface); }
  .err { margin: 0; color: var(--md-error); font-size: 0.85rem; }
  .save { min-block-size: var(--target-min); border: none; border-radius: 999px; background: var(--md-primary); color: var(--md-on-primary); font: inherit; font-weight: 700; }
</style>
