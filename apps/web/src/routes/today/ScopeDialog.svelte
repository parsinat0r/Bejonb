<script lang="ts">
  import type { EditScope } from '../../lib/domain/engine/task-actions';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, kind, recurring = true, busy, error, returnFocus, allowed, onselect, onclose, onclosed }: {
    open: boolean; kind: 'save' | 'delete' | 'snooze' | 'move'; recurring?: boolean; busy: boolean;
    error?: string | null; returnFocus?: HTMLElement | null;
    allowed?: readonly EditScope[];
    onselect: (scope: EditScope) => void; onclose: () => void; onclosed?: () => void;
  } = $props();

  let cancel = $state<HTMLButtonElement>();
  const titles = {
    save: 'این تغییر روی کدوم مورد اعمال بشه؟',
    delete: 'کدوم مورد از این تکرار حذف بشه؟',
    snooze: 'کدوم مورد به روز بعد منتقل بشه؟',
    move: 'دامنه انتقال',
  };
  const labels = [['THIS_ONLY', 'فقط همین یک بار'], ['THIS_AND_FUTURE', 'این بار و بعدی‌ها'], ['ALL', 'همه‌ی موارد']] as const;
</script>

<Sheet {open} {returnFocus} initialFocus={cancel} title={recurring ? titles[kind] : 'حذف وظیفه'}
  onclose={() => { if (!busy) onclose(); }} {onclosed}>
  <div class="scope">
    {#if error}<p role="alert">{error}</p>{/if}
    {#if recurring}
      {#if allowed && allowed.length < labels.length}<p>برای حفظ وظایف و سوابق ثبت‌شده، بعضی گزینه‌ها در دسترس نیستند.</p>{/if}
      {#each labels as [value, label] (value)}
        <button type="button" class={['shell-action', { destructive: kind === 'delete' }]} disabled={busy || (allowed !== undefined && !allowed.includes(value))}
          onclick={() => onselect(value)}>{label}</button>
      {/each}
    {:else}
      <button type="button" class="shell-action destructive" disabled={busy} onclick={() => onselect('ALL')}>حذف</button>
    {/if}
    <button type="button" class="shell-action" bind:this={cancel} disabled={busy} onclick={onclose}>انصراف</button>
  </div>
</Sheet>

<style>
  .scope { display: grid; gap: var(--space-2); }
  .scope button { justify-content: start; background: var(--md-surface-container-high); }
  .destructive, [role='alert'] { color: var(--md-error); }
</style>
