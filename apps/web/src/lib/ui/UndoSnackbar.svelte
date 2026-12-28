<script lang="ts">
  import { measureBottomBar } from './bottom-bar';
  import { onDestroy } from 'svelte';
  import { undoQueue, type UndoEntry } from '../state/undo.svelte';
  import Icon from './Icon.svelte';

  let { action, busy, onundo }: {
    action: UndoEntry | undefined; busy: boolean; onundo: (entry: UndoEntry) => void;
  } = $props();

  let hasFocus = $state(false);
  $effect(() => {
    if (!action) hasFocus = false;
    undoQueue.setPaused(!action || busy || hasFocus || undoQueue.modalOpen);
  });
  onDestroy(() => undoQueue.dispose());
</script>

{#if action}
  <div {@attach measureBottomBar('undo')} class="snackbar" onfocusin={() => { hasFocus = true; }}
    onfocusout={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hasFocus = false; }}>
    <span role="status">{action.label}</span>
    <div class="snackbar-actions">
      <button class="shell-action" type="button" disabled={busy} onclick={() => action && onundo(action)}>بازگردانی</button>
      <button class="shell-action" type="button" aria-label="بستن پیام" disabled={busy}
        onclick={() => action && undoQueue.dismiss(action)}><Icon name="close" size={18} /></button>
    </div>
  </div>
{/if}

<style>
  .snackbar {
    position: fixed;
    z-index: 2;
    inset-block-end: var(--bottom-undo-start);
    inset-inline: max(16px, env(safe-area-inset-left), env(safe-area-inset-right));
    max-inline-size: 34rem;
    margin-inline: auto;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2);
    padding: 6px 16px;
    border-radius: var(--radius-control);
    background: var(--md-on-surface);
    color: var(--md-surface);
    box-shadow: 0 4px 12px rgb(0 0 0 / 0.24);
  }
  .snackbar-actions { display: flex; flex-wrap: wrap; }
  .snackbar button {
    background: transparent;
    color: inherit;
  }
</style>
