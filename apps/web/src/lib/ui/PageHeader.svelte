<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children, actions }: {
    children: Snippet;
    actions?: Snippet;
  } = $props();
</script>

<header class="page-header">
  <div class="ph-start">
    <img class="ph-mark" src="/icons/logo-128.webp" alt="" width="24" height="24" />
    <div class="ph-copy">{@render children()}</div>
  </div>
  {#if actions}
    <div class="ph-actions">{@render actions()}</div>
  {/if}
</header>

<style>
  .page-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-block-size: 64px;
    padding-block: 8px;
  }
  .ph-start {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1 1 140px;
    min-inline-size: 0;
  }
  .ph-mark {
    display: block;
    flex: none;
    inline-size: 24px;
    block-size: 24px;
    object-fit: contain;
    -webkit-user-drag: none;
  }
  .ph-copy {
    display: grid;
    gap: 1px;
    min-inline-size: 0;
  }
  .ph-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px;
    flex: 0 0 auto;
    margin-inline-start: auto;
  }
  .page-header :global(h2) {
    margin: 0;
    font: var(--type-title-l);
    font-size: 22px;
    line-height: 30px;
    font-weight: 600;
    color: var(--md-on-background);
  }
  .page-header :global(.ph-btn) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-inline-size: 48px;
    min-block-size: 48px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--md-on-surface-variant);
    font: var(--type-label-m);
    padding-inline: 0;
    cursor: pointer;
  }
  .page-header :global(.ph-pill) {
    padding-inline: 12px;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
  }
  .page-header :global(.ph-btn:focus-visible) {
    outline: 2px solid var(--md-primary);
    outline-offset: 2px;
  }
</style>
