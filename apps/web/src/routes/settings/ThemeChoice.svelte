<script lang="ts">
  import Icon from '../../lib/ui/Icon.svelte';
  import type { WebPreferences } from '../../lib/settings/preferences';

  let { value, disabled = false, onchange }: {
    value: WebPreferences['darkMode'];
    disabled?: boolean;
    onchange: (next: WebPreferences['darkMode']) => void;
  } = $props();

  const options: ReadonlyArray<{ id: WebPreferences['darkMode']; label: string }> = [
    { id: 'system', label: 'سیستم' },
    { id: 'light', label: 'روشن' },
    { id: 'dark', label: 'تیره' },
  ];
</script>

<fieldset class="choice-group" {disabled} aria-labelledby="theme-choice-title">
  <div id="theme-choice-title" class="row-title">
    <span class="badge p"><Icon name="brightness-medium" size={20} /></span>
    <span>حالت نمایش</span>
  </div>
  <p class="hint">روشنایی بجنب رو انتخاب کن.</p>
  <div class="segments">
    {#each options as opt (opt.id)}
      <label class={['segment', { active: value === opt.id }]}>
        <input
          class="sr-only"
          type="radio"
          name="dark-mode"
          value={opt.id}
          checked={value === opt.id}
          onchange={() => onchange(opt.id)}
        />
        {#if value === opt.id}<Icon name="check" size={16} />{/if}
        <span>{opt.label}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  .choice-group { border: 0; padding: 12px 16px; margin: 0; display: grid; gap: 8px; min-inline-size: 0; max-inline-size: 100%; }
  .row-title { display: flex; align-items: center; gap: 12px; font: var(--type-title-m); padding: 0; min-inline-size: 0; }
  .badge { display: grid; place-items: center; inline-size: 40px; block-size: 40px; border-radius: 13px; flex: none; }
  .badge.p { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .hint { margin: 0; font: var(--type-body-m); color: var(--md-on-surface-variant); }
  .segments {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    border: 1px solid var(--md-outline);
    border-radius: 999px;
    overflow: hidden;
    min-inline-size: 0;
  }
  @media (max-width: 340px) {
    .choice-group { padding: 10px 12px; }
    .segments { grid-template-columns: 1fr; border-radius: 18px; }
    .segment + .segment { border-inline-start: 0; border-block-start: 1px solid var(--md-outline); }
  }
  .segment {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-block-size: var(--target-min);
    padding-inline: 8px;
    background: transparent;
    color: var(--md-on-surface);
    font: var(--type-label-l);
    cursor: pointer;
    transition: background-color 180ms ease, color 180ms ease;
  }
  .segment + .segment { border-inline-start: 1px solid var(--md-outline); }
  .segment.active { background: var(--md-secondary-container); color: var(--md-on-secondary-container); }
  .segment:has(input:focus-visible) { outline: 2px solid var(--md-primary); outline-offset: -2px; }
  .sr-only { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; cursor: pointer; }
</style>
