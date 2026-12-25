<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';
  import { isRecurring } from '../../lib/domain/engine/recurrence';
  import type { StudyItem, StudyItemStatus } from '../../lib/domain/model';

  import Icon from '../../lib/ui/Icon.svelte';
  import { toPersianDigits } from '../../lib/domain/text/digits';

  let { rows, inbox = [], row, onstatus }: {
    rows: PlannedOccurrence[];
    inbox?: PlannedOccurrence[];
    row: Snippet<[PlannedOccurrence]>;
    onstatus?: (item: StudyItem, status: StudyItemStatus) => void;
  } = $props();
  const columns = [['TODO', 'برای انجام'], ['IN_PROGRESS', 'در حال انجام'], ['DONE', 'انجام‌شده']] as const;
</script>

{#if inbox.length}
  <section class="lane inbox-lane" aria-label="صندوق">
    <h3>
      <span class="lane-title"><Icon name="inbox" size={18} /> صندوق</span>
      <span class="lane-count">{toPersianDigits(inbox.length)}</span>
    </h3>
    <ul>
      {#each inbox as item (item.item.id + '|' + item.occurrenceKey)}
        {@render row(item)}
      {/each}
    </ul>
  </section>
{/if}

{#each columns as [status, label] (status)}
  {const matches = $derived(rows.filter((item) => Boolean(item.occurrenceDate) && item.state === status))}
  <section class="lane" aria-label={label}>
    <h3>
      <span class="lane-title">{label}</span>
      <span class="lane-count">{toPersianDigits(matches.length)}</span>
    </h3>
    {#if matches.length}
      <ul>
        {#each matches as item (item.item.id + '|' + item.occurrenceKey)}
          <li class="board-item">
            {@render row(item)}
            {#if onstatus && !isRecurring(item.item) && status !== 'DONE'}
              <button
                type="button"
                class="status-btn"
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
  .lane {
    display: grid;
    gap: 8px;
    padding: 12px;
    border: 1px solid color-mix(in srgb, var(--md-outline-variant) 55%, transparent);
    border-radius: var(--radius-card);
    background: var(--md-surface-container-low);
  }
  .inbox-lane { border-color: color-mix(in srgb, var(--md-primary) 35%, transparent); }
  h3 {
    margin: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font: var(--type-title-s);
    color: var(--md-primary);
  }
  .lane-title { display: inline-flex; align-items: center; gap: 6px; }
  .lane-count {
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface-variant);
    font: var(--type-label-m);
  }
  p, ul { margin: 0; }
  ul { display: grid; gap: 2px; padding: 0; list-style: none; }
  .board-item { display: grid; gap: 4px; }
  .status-btn {
    justify-self: start;
    min-block-size: var(--target-min);
    padding-inline: 14px;
    border: 0;
    border-radius: 999px;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    font: var(--type-label-l);
    cursor: pointer;
  }
  p { font: var(--type-body-m); color: var(--md-on-surface-variant); }
</style>
