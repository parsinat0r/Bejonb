<script lang="ts">
  import { OCCASION_CATEGORIES, OCCASION_CATEGORY_LABELS, type OccasionCategory } from '../../lib/domain/date/occasions';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import type { CategoryFilter } from '../../lib/state/calendar-view.svelte';

  let { categories, ontoggle }: {
    categories: CategoryFilter;
    ontoggle: (category: OccasionCategory) => void;
  } = $props();
</script>

<details class="cal-legend-wrap" open>
  <summary>مناسبت‌ها · {toPersianDigits(categories.size)} از ۴</summary>
  <div class="cal-legend" role="group" aria-label="فیلتر مناسبت‌ها">
    {#each OCCASION_CATEGORIES as category (category)}
      <button
        type="button"
        class="cal-chip"
        aria-pressed={categories.has(category)}
        onclick={() => ontoggle(category)}
      >
        {OCCASION_CATEGORY_LABELS[category]}
      </button>
    {/each}
  </div>
</details>

<style>
  .cal-legend-wrap summary {
    min-block-size: var(--target-min);
    align-content: center;
    font-size: 0.88rem;
    font-weight: 600;
    cursor: pointer;
  }
  .cal-legend { display: flex; flex-wrap: wrap; gap: var(--space-2); padding-block-start: var(--space-1); }
  .cal-chip {
    min-block-size: var(--target-min);
    padding-inline: var(--space-3);
    border: 1px solid var(--md-outline-variant);
    border-radius: 999px;
    background: transparent;
    color: var(--md-on-surface-variant);
    font: inherit;
    font-size: 0.78rem;
  }
  .cal-chip[aria-pressed='true'] {
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
    border-color: transparent;
  }
</style>
