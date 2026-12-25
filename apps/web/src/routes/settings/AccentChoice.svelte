<script lang="ts">
  import Icon from '../../lib/ui/Icon.svelte';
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
  <legend>
    <span class="badge p"><Icon name="palette" size={20} /></span>
    <span>پالت رنگی</span>
  </legend>
  <div class="swatch-grid">
    {#each accentIds as id (id)}
      <label class={['swatch-item', { active: value === id }]}>
        <input
          class="sr-only"
          type="radio"
          name="accent-preset"
          value={id}
          checked={value === id}
          onchange={() => onchange(id)}
        />
        <span class="dot" style:background={presetSwatches[id][scheme]} aria-hidden="true">
          {#if value === id}<Icon name="check" size={14} />{/if}
        </span>
        <span class="name">{presetLabels[id]}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  .accent-group { border: 0; padding: 12px 16px; margin: 0; display: grid; gap: 10px; }
  legend { display: flex; align-items: center; gap: 12px; font: var(--type-title-m); padding: 0; }
  .badge { display: grid; place-items: center; inline-size: 40px; block-size: 40px; border-radius: 13px; flex: none; }
  .badge.p { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .swatch-grid { display: flex; flex-wrap: wrap; gap: 8px 10px; }
  .swatch-item {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-block-size: var(--target-min);
    padding-inline: 10px 14px;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--md-outline-variant) 50%, transparent);
    background: var(--md-surface-container);
    cursor: pointer;
    transition: border-color 180ms ease, background-color 180ms ease;
  }
  .swatch-item.active {
    border: 1.5px solid var(--md-primary);
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
  }
  .swatch-item:has(input:focus-visible) { outline: 2px solid var(--md-primary); outline-offset: 2px; }
  .dot {
    display: grid;
    place-items: center;
    inline-size: 22px;
    block-size: 22px;
    border-radius: 50%;
    color: #fff;
    flex: none;
  }
  .name { font: var(--type-label-l); }
  .sr-only { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; cursor: pointer; }
</style>
