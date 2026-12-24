<script module lang="ts">
  export interface UndoAction {
    label: string;
    run(): Promise<void>;
  }
</script>

<script lang="ts">
  let { action, busy, onundo, onexpire }: {
    action: UndoAction | null;
    busy: boolean;
    onundo: (action: UndoAction) => void;
    onexpire: (action: UndoAction) => void;
  } = $props();

  let hasFocus = $state(false);
  $effect(() => {
    const current = action;
    if (!current || busy || hasFocus) return;
    const timeout = setTimeout(() => onexpire(current), 6000);
    return () => clearTimeout(timeout);
  });
</script>

{#if action}
  <div class="snackbar">
    <span role="status">{action.label}</span>
    <button class="shell-action" type="button" disabled={busy}
      onfocus={() => { hasFocus = true; }} onblur={() => { hasFocus = false; }}
      onclick={() => action && onundo(action)}>
      بازگردانی
    </button>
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
  .snackbar button {
    background: transparent;
    color: var(--md-inverse-primary);
  }
</style>
