<script lang="ts">
  import { OCCASION_CATEGORIES, OCCASION_CATEGORY_LABELS, type OccasionCategory } from '../../lib/domain/date/occasions';
  import type { CategoryFilter } from '../../lib/state/calendar-view.svelte';

  let { categories, ontoggle }: {
    categories: CategoryFilter;
    ontoggle: (category: OccasionCategory) => void;
  } = $props();
</script>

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

<style>
  .cal-legend { display: flex; flex-wrap: wrap; gap: var(--space-2); }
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
