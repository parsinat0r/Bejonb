<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';
  import { isRecurring } from '../../lib/domain/engine/recurrence';
  import type { StudyItem, StudyItemStatus } from '../../lib/domain/model';

  let { rows, inbox = [], row, onstatus }: {
    rows: PlannedOccurrence[];
    inbox?: PlannedOccurrence[];
    row: Snippet<[PlannedOccurrence]>;
    onstatus?: (item: StudyItem, status: StudyItemStatus) => void;
  } = $props();
  const columns = [['TODO', 'برای انجام'], ['IN_PROGRESS', 'در حال انجام'], ['DONE', 'انجام‌شده']] as const;
</script>

{#if inbox.length}
  <section aria-label="صندوق">
    <h3>صندوق</h3>
    <ul>
      {#each inbox as item (item.item.id + '|' + item.occurrenceKey)}
        {@render row(item)}
      {/each}
    </ul>
  </section>
{/if}

{#each columns as [status, label] (status)}
  {const matches = $derived(rows.filter((item) => Boolean(item.occurrenceDate) && item.state === status))}
  <section aria-label={label}>
    <h3>{label}</h3>
    {#if matches.length}
      <ul>
        {#each matches as item (item.item.id + '|' + item.occurrenceKey)}
          <li class="board-item">
            {@render row(item)}
            {#if onstatus && !isRecurring(item.item) && status !== 'DONE'}
              <button
                type="button"
                class="shell-action status-btn"
                onclick={() => onstatus(item.item, status === 'TODO' ? 'IN_PROGRESS' : 'TODO')}
              >
                {status === 'TODO' ? 'شروع' : 'بازگشت به برای انجام'}
              </button>
            {/if}
          </li>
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
  ul { display: grid; gap: var(--space-2); padding: 0; list-style: none; }
  .board-item { display: grid; gap: var(--space-1); }
  .status-btn { justify-self: start; font-size: 0.85rem; }
  p { color: var(--md-on-surface-variant); }
</style>
