<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';

  let { rows, row }: { rows: PlannedOccurrence[]; row: Snippet<[PlannedOccurrence]> } = $props();
  const columns = [['TODO', 'برای انجام'], ['IN_PROGRESS', 'در حال انجام'], ['DONE', 'انجام‌شده']] as const;
</script>

{#each columns as [status, label] (status)}
  {const matches = $derived(rows.filter((item) => item.state === status))}
  <section aria-label={label}>
    <h3>{label}</h3>
    {#if matches.length}
      <ul>
        {#each matches as item (item.item.id + '|' + item.occurrenceKey)}
          {@render row(item)}
        {/each}
      </ul>
    {:else}
      <p>موردی در این ستون نیست</p>
    {/if}
  </section>
{/each}

<style>
  section { padding: var(--space-3); border-radius: var(--radius-control); background: var(--md-surface-container-low); }
  h3, p, ul { margin: 0; }
  ul { display: grid; gap: var(--space-2); padding: 0; }
  p { color: var(--md-on-surface-variant); }
</style>
