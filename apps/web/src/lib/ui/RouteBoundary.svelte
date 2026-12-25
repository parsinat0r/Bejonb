<script lang="ts" generics="Props extends Record<string, unknown>">
  import type { Component, Snippet } from 'svelte';

  let { load, props, children, onretry }: {
    load?: () => Promise<{ default: Component<Props> }>;
    props?: Props;
    children?: Snippet;
    onretry?: () => void;
  } = $props();
</script>

{#snippet unavailable()}
  <div role="alert">
    <p>این بخش باز نشد.</p>
    <button class="shell-action" onclick={() => onretry ? onretry() : window.location.reload()}>تلاش دوباره</button>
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
      <Route {...({ ...props } as Props)} />
    {:catch}
      {@render unavailable()}
    {/await}
  {:else}
    {@render children?.()}
  {/if}
</svelte:boundary>
