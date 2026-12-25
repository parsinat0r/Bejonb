<script lang="ts">
  import { OCCASION_CATEGORIES, OCCASION_CATEGORY_LABELS, type OccasionCategory } from '../../lib/domain/date/occasions';

  let { selected, disabled = false, ontoggle }: {
    selected: readonly OccasionCategory[];
    disabled?: boolean;
    ontoggle: (category: OccasionCategory) => void;
  } = $props();
</script>

<fieldset class="occasion-group" {disabled}>
  <legend>مناسبت‌ها</legend>
  <p class="sub">تعطیلی‌ها همیشه مشخصن.</p>
  <div class="list">
    {#each OCCASION_CATEGORIES as cat (cat)}
      <label class="cat-row">
        <input
          type="checkbox"
          checked={selected.includes(cat)}
          onchange={() => ontoggle(cat)}
        />
        <span>{OCCASION_CATEGORY_LABELS[cat]}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  .occasion-group { border: 0; padding: 0; margin: 0; display: grid; gap: var(--space-1); }
  legend { font-weight: 600; font-size: 0.95rem; }
  .sub { margin: 0; font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .list { display: grid; gap: var(--space-1); }
  .cat-row {
    display: flex; align-items: center; gap: var(--space-2);
    min-block-size: var(--target-min); cursor: pointer;
  }
  .cat-row input { inline-size: 20px; block-size: 20px; accent-color: var(--md-primary); flex: none; }
</style>
