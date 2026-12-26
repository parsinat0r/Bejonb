<script lang="ts">
  import type { Snippet } from 'svelte';
  import { addDays } from '../../lib/domain/date/gregorian';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';
  import { isRecurring } from '../../lib/domain/engine/recurrence';
  import type { IsoDate, StudyItem, StudyItemStatus } from '../../lib/domain/model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { planView } from '../../lib/state/plan-view.svelte';
  import Icon from '../../lib/ui/Icon.svelte';

  let { rows, inbox = [], row, onstatus, onschedule }: {
    rows: PlannedOccurrence[];
    inbox?: PlannedOccurrence[];
    row: Snippet<[PlannedOccurrence]>;
    onstatus?: (item: StudyItem, status: StudyItemStatus) => void;
    onschedule?: (itemId: string, targetDate: IsoDate) => void;
  } = $props();
  const columns = [['TODO', 'برای انجام'], ['IN_PROGRESS', 'در حال انجام'], ['DONE', 'انجام‌شده']] as const;
</script>

{#if inbox.length}
  <section aria-label="صندوق">
    <details class="lane inbox-lane" open>
      <summary>
        <span class="lane-title"><Icon name="inbox" size={18} /> صندوق</span>
        <span class="lane-count">{toPersianDigits(inbox.length)}</span>
      </summary>
      <div class="lane-items">
        {#each inbox as item (item.item.id + '|' + item.occurrenceKey)}
          <div class="board-item">
            <ul>{@render row(item)}</ul>
            {#if onschedule}
              <div class="item-actions">
                <button type="button" class="status-btn" aria-label={`انتقال ${item.item.title} به امروز`} onclick={() => onschedule(item.item.id, planView.today)}>امروز</button>
                <button type="button" class="status-btn subtle" aria-label={`انتقال ${item.item.title} به فردا`} onclick={() => onschedule(item.item.id, addDays(planView.today, 1))}>فردا</button>
              </div>
            {/if}
          </div>
        {/each}
      </div>
    </details>
  </section>
{/if}

{#each columns as [status, label] (status)}
  {const matches = $derived(rows.filter((item) => Boolean(item.occurrenceDate) && item.state === status))}
  <section aria-label={label}>
    <details class="lane" open={matches.length > 0}>
      <summary>
        <span class="lane-title">{label}</span>
        <span class="lane-count">{toPersianDigits(matches.length)}</span>
      </summary>
      {#if matches.length}
        <div class="lane-items">
          {#each matches as item (item.item.id + '|' + item.occurrenceKey)}
            <div class="board-item">
              <ul>{@render row(item)}</ul>
              {#if onstatus && !isRecurring(item.item) && status !== 'DONE'}
                <div class="item-actions">
                  <button
                    type="button"
                    class="status-btn"
                    aria-label={status === 'TODO' ? `شروع: ${item.item.title}` : `بازگشت به برای انجام: ${item.item.title}`}
                    onclick={() => onstatus(item.item, status === 'TODO' ? 'IN_PROGRESS' : 'TODO')}
                  >
                    {status === 'TODO' ? 'شروع' : 'بازگشت به برای انجام'}
                  </button>
                </div>
              {/if}
            </div>
          {/each}
        </div>
      {:else}
        <p class="empty-lane">موردی در این ستون نیست</p>
      {/if}
    </details>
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
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-block-size: 36px;
    font: var(--type-title-s);
    color: var(--md-primary);
    cursor: pointer;
    list-style: none;
  }
  summary::-webkit-details-marker { display: none; }
  .lane-title { display: inline-flex; align-items: center; gap: 6px; }
  .lane-count {
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface-variant);
    font: var(--type-label-m);
  }
  .lane-items { display: grid; gap: 10px; margin-block-start: 6px; }
  ul { display: grid; gap: 2px; margin: 0; padding: 0; list-style: none; }
  .board-item {
    display: grid;
    gap: 6px;
    padding: 8px;
    border: 1px solid color-mix(in srgb, var(--md-outline-variant) 42%, transparent);
    border-radius: var(--radius-control);
    background: var(--md-surface-container);
  }
  .item-actions { display: flex; flex-wrap: wrap; gap: 6px; }
  .status-btn {
    min-block-size: var(--target-min);
    padding-inline: 14px;
    border: 0;
    border-radius: 999px;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    font: var(--type-label-m);
    cursor: pointer;
  }
  .status-btn.subtle {
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
  }
  .empty-lane { margin: 6px 0 0; font: var(--type-body-m); color: var(--md-on-surface-variant); }
</style>
