<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import type { ImportMode, ImportPlan } from '../../lib/backup/service';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, plan, busy = false, error = '', onconfirm, onclose }: {
    open: boolean;
    plan: ImportPlan | null;
    busy?: boolean;
    error?: string;
    onconfirm: (mode: ImportMode) => void;
    onclose: () => void;
  } = $props();

  let mode = $state<ImportMode | null>(null);
  let lastPlan: ImportPlan | null = null;
  $effect(() => {
    if (plan !== lastPlan) {
      lastPlan = plan;
      mode = null;
    }
  });

  const activeCounts = $derived(
    !plan ? null : (mode === 'replace' ? plan.replace.counts : plan.merge.counts),
  );
  const confirmLabel = $derived(
    mode === 'replace' ? 'جایگزین کن' : mode === 'merge' ? 'ادغام کن' : 'یک روش انتخاب کن',
  );
</script>

<Sheet {open} title="پیش‌نمایش بازیابی" onclose={() => { if (!busy) onclose(); }}>
  {#if plan && activeCounts}
    <div class="preview">
      <p class="meta">نسخه فایل: {toPersianDigits(plan.schemaVersion)}</p>
      <ul class="counts">
        <li>وظایف: {toPersianDigits(activeCounts.tasks)}</li>
        <li>گروه‌ها: {toPersianDigits(activeCounts.groups)}</li>
        <li>جلسه‌های تمرکز: {toPersianDigits(activeCounts.sessions)}</li>
        <li>کارت‌های مرور: {toPersianDigits(activeCounts.cards)}</li>
      </ul>

      {#if plan.hasPreferences}
        <p class="note">تنظیمات فایل هم اعمال می‌شن.</p>
      {/if}
      {#if plan.emptyIncomingCategories}
        <p class="note">دسته‌های خالی فایل، انتخاب فعلی رو تغییر نمی‌دن.</p>
      {/if}

      <fieldset class="mode-group" disabled={busy}>
        <legend>روش بازیابی</legend>
        <label class={['mode-opt', { active: mode === 'merge' }]}>
          <input type="radio" name="import-mode" value="merge" checked={mode === 'merge'} onchange={() => { mode = 'merge'; }} />
          <span>ادغام با داده‌های فعلی</span>
        </label>
        <label class={['mode-opt destructive', { active: mode === 'replace' }]}>
          <input type="radio" name="import-mode" value="replace" checked={mode === 'replace'} onchange={() => { mode = 'replace'; }} />
          <span>جایگزینی کامل داده‌های فعلی</span>
        </label>
      </fieldset>

      {#if error}<p class="err" role="alert">{error}</p>{/if}

      <div class="actions">
        <button type="button" class="btn" disabled={busy} onclick={onclose}>انصراف</button>
        <button
          type="button"
          class={['btn', mode === 'replace' ? 'danger' : 'primary']}
          disabled={busy || mode === null}
          onclick={() => { if (mode) onconfirm(mode); }}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  {/if}
</Sheet>

<style>
  .preview { display: grid; gap: var(--space-3); }
  .meta, .note, .err { margin: 0; font-size: 0.9rem; }
  .note { color: var(--md-on-surface-variant); }
  .err { color: var(--md-error); }
  .counts { margin: 0; padding-inline-start: 1.25rem; display: grid; gap: 0.25rem; }
  .mode-group { border: 0; padding: 0; margin: 0; display: grid; gap: var(--space-2); }
  .mode-group legend { font-weight: 600; }
  .mode-opt {
    display: flex; align-items: center; gap: var(--space-2);
    min-block-size: var(--target-min); padding-inline: var(--space-3);
    border-radius: var(--radius-control); background: var(--md-surface-container-high); cursor: pointer;
  }
  .mode-opt.active { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .mode-opt.destructive.active { background: var(--md-error-container); color: var(--md-on-error-container); }
  .actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .btn {
    flex: 1 1 auto; min-block-size: var(--target-min); padding-inline: var(--space-3);
    border: 0; border-radius: var(--radius-control); background: var(--md-surface-container-high);
    color: inherit; font: inherit; font-weight: 600; cursor: pointer;
  }
  .btn.primary { background: var(--md-primary); color: var(--md-on-primary); }
  .btn.danger { background: var(--md-error); color: var(--md-on-error); }
  .btn:disabled { opacity: 0.55; cursor: not-allowed; }
</style>
