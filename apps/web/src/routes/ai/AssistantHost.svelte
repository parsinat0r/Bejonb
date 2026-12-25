<script lang="ts">
  let { open, returnFocus, onclose }: {
    open: boolean;
    returnFocus?: HTMLElement | null;
    onclose: () => void;
  } = $props();

  let sheetMod = $state<Promise<typeof import('./AiAssistantSheet.svelte')>>();
  $effect(() => {
    if (open) sheetMod ??= import('./AiAssistantSheet.svelte');
  });
</script>

{#if open && sheetMod}
  {#await sheetMod then { default: AiAssistantSheet }}
    <AiAssistantSheet {open} {onclose} />
  {:catch}
    <div class="ai-err" role="alert">
      <p>دستیار باز نشد.</p>
      <div class="ai-err-actions">
        <button type="button" onclick={() => { sheetMod = import('./AiAssistantSheet.svelte'); }}>تلاش دوباره</button>
        <button type="button" onclick={() => { sheetMod = undefined; onclose(); returnFocus?.focus({ preventScroll: true }); }}>بستن</button>
      </div>
    </div>
  {/await}
{/if}

<style>
  .ai-err {
    position: fixed;
    inset-inline: 16px;
    inset-block-end: 96px;
    z-index: 6;
    display: grid;
    gap: 8px;
    padding: 14px;
    border-radius: var(--radius-card);
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.2);
  }
  .ai-err p { margin: 0; font: var(--type-body-m); }
  .ai-err-actions { display: flex; gap: 8px; }
  .ai-err-actions button { min-block-size: 48px; padding-inline: 16px; border: 1px solid var(--md-outline-variant); border-radius: 999px; background: var(--md-surface-container); font: var(--type-label-l); }
</style>
