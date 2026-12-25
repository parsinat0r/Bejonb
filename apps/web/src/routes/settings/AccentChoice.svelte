<script lang="ts">
  import { accentIds, presetLabels, presetSwatches, type AccentId } from '../../lib/theme/tokens';
  import type { Scheme } from '../../lib/theme/theme-contract';

  let { value, scheme, disabled = false, onchange }: {
    value: AccentId;
    scheme: Scheme;
    disabled?: boolean;
    onchange: (next: AccentId) => void;
  } = $props();
</script>

<fieldset class="accent-group" {disabled}>
  <legend>پالت رنگی</legend>
  <div class="swatch-grid">
    {#each accentIds as id (id)}
      <label class={['swatch-item', { active: value === id }]}>
        <input
          type="radio"
          name="accent-preset"
          value={id}
          checked={value === id}
          onchange={() => onchange(id)}
        />
        <span class="dot" style:background={presetSwatches[id][scheme]} aria-hidden="true"></span>
        <span class="name">{presetLabels[id]}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  .accent-group { border: 0; padding: 0; margin: 0; display: grid; gap: var(--space-2); }
  legend { font-weight: 600; font-size: 0.95rem; }
  .swatch-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); }
  .swatch-item {
    display: flex; align-items: center; gap: var(--space-2);
    min-block-size: var(--target-min); padding-inline: var(--space-2);
    border-radius: var(--radius-control); background: var(--md-surface-container-high);
    cursor: pointer;
  }
  .swatch-item.active { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .dot { inline-size: 18px; block-size: 18px; border-radius: 50%; flex: none; }
  .name { font-size: 0.9rem; font-weight: 500; overflow-wrap: anywhere; }
  input { accent-color: var(--md-primary); }
</style>
