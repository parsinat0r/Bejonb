<script lang="ts">
  import type { Component, Snippet } from 'svelte';

  let { load, children }: { load?: () => Promise<{ default: Component }>; children?: Snippet } = $props();
</script>

{#snippet unavailable()}
  <div role="alert">
    <p>این بخش باز نشد.</p>
    <button class="shell-action" onclick={() => window.location.reload()}>بارگیری دوباره</button>
  </div>
{/snippet}

<svelte:boundary>
  {#snippet failed()}
    {@render unavailable()}
  {/snippet}
  {#if load}
    {#await load()}
      <p role="status">در حال بارگیری…</p>
    {:then { default: Route }}
      <Route />
    {:catch}
      {@render unavailable()}
    {/await}
  {:else}
    {@render children?.()}
  {/if}
</svelte:boundary>
