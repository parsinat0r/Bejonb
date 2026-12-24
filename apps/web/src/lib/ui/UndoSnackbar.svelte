<script lang="ts">
  import { onDestroy } from 'svelte';
  import { undoQueue, type UndoEntry } from '../state/undo.svelte';
  import Icon from './Icon.svelte';

  let { action, busy, onundo }: {
    action: UndoEntry | undefined; busy: boolean; onundo: (entry: UndoEntry) => void;
  } = $props();

  let hasFocus = $state(false);
  $effect(() => {
    if (!action) hasFocus = false;
    undoQueue.setPaused(!action || busy || hasFocus);
  });
  onDestroy(() => undoQueue.dispose());
</script>

{#if action}
  <div class="snackbar" onfocusin={() => { hasFocus = true; }}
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
    z-index: 1;
    inset-block-end: calc(68px + max(var(--space-3), env(safe-area-inset-bottom), var(--keyboard-inset, 0px)));
    inset-inline: max(var(--space-4), env(safe-area-inset-left), env(safe-area-inset-right));
    max-inline-size: 34rem;
    margin-inline: auto;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) var(--space-4);
    border-radius: var(--radius-control);
    background: var(--md-inverse-surface);
    color: var(--md-inverse-on-surface);
  }
  .snackbar-actions { display: flex; flex-wrap: wrap; }
  .snackbar button {
    background: transparent;
    color: var(--md-inverse-primary);
  }
</style>
