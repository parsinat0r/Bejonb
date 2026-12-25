<script lang="ts">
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

<fieldset class="choice-group" {disabled}>
  <legend>حالت نمایش</legend>
  <p class="hint">روشنایی بجنب رو انتخاب کن.</p>
  <div class="segments">
    {#each options as opt (opt.id)}
      <label class={['segment', { active: value === opt.id }]}>
        <input
          type="radio"
          name="dark-mode"
          value={opt.id}
          checked={value === opt.id}
          onchange={() => onchange(opt.id)}
        />
        <span>{opt.label}</span>
      </label>
    {/each}
  </div>
</fieldset>

<style>
  .choice-group { border: 0; padding: 0; margin: 0; display: grid; gap: var(--space-1); }
  legend { font-weight: 600; font-size: 0.95rem; }
  .hint { margin: 0; font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .segments { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-1); }
  .segment {
    display: flex; align-items: center; justify-content: center; gap: 0.35rem;
    min-block-size: var(--target-min); padding-inline: var(--space-2);
    border-radius: var(--radius-control); background: var(--md-surface-container-high);
    cursor: pointer; font-weight: 500;
  }
  .segment.active { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  input { accent-color: var(--md-primary); }
</style>
