<script lang="ts">
  import { presetLabels } from '../../lib/theme/tokens';
  import { app } from '../../lib/state/app.svelte';
  import type { PreferenceChange } from '../../lib/settings/preferences';
  import { effectiveScheme } from '../../lib/settings/theme-runtime.svelte';
  import AccentChoice from './AccentChoice.svelte';
  import ThemeChoice from './ThemeChoice.svelte';

  type Section = 'today' | 'focus' | 'calendar' | 'reminders' | 'appearance' | 'data' | 'about';

  let { ongroups }: {
    ongroups: (trigger: HTMLElement) => void;
  } = $props();

  let open = $state<Section | null>(null);
  let busy = $state(false);
  let error = $state('');

  const prefs = $derived(app.webPreferences);
  const scheme = $derived(effectiveScheme(prefs.darkMode));
  const modeLabel = $derived(
    prefs.darkMode === 'dark' ? 'تیره' : prefs.darkMode === 'light' ? 'روشن' : 'سیستم',
  );

  function toggle(section: Section) {
    open = open === section ? null : section;
  }

  async function save(change: PreferenceChange) {
    if (!app.repository || busy) return;
    busy = true;
    error = '';
    try {
      await app.repository.updatePreference(change);
    } catch {
      error = 'ذخیره نشد. دوباره امتحان کن.';
    } finally {
      busy = false;
    }
  }
</script>

<div class="settings-body">
  {#if error}<p class="save-error" role="alert">{error}</p>{/if}

  <section class="group">
    <button
      type="button"
      class="group-head"
      aria-expanded={open === 'today'}
      onclick={() => toggle('today')}
    >
      <span class="title">امروز و برنامه‌ریزی</span>
      <span class="sub">نمایش وظایف، گروه‌ها و جعبه مرور</span>
    </button>
    {#if open === 'today'}
      <div class="group-panel">
        <button type="button" class="row-action" onclick={(e) => ongroups(e.currentTarget)}>
          <span class="title">مدیریت گروه‌ها</span>
          <span class="sub">گروه بساز یا گروه‌هات رو ویرایش کن.</span>
        </button>
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      aria-expanded={open === 'appearance'}
      onclick={() => toggle('appearance')}
    >
      <span class="title">ظاهر و حرکت</span>
      <span class="sub">{modeLabel} · {presetLabels[prefs.accentPreset]}</span>
    </button>
    {#if open === 'appearance'}
      <div class="group-panel">
        <ThemeChoice
          value={prefs.darkMode}
          disabled={busy}
          onchange={(value) => save({ key: 'darkMode', value })}
        />

        <AccentChoice
          value={prefs.accentPreset}
          {scheme}
          disabled={busy}
          onchange={(value) => save({ key: 'accentPreset', value })}
        />

        {#if scheme === 'dark'}
          <label class="switch-row">
            <span>
              <span class="title">مشکی خالص</span>
              <span class="sub">پس‌زمینه رو در حالت تیره مشکی کن.</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={prefs.oledBlack}
              disabled={busy}
              onchange={(e) => save({ key: 'oledBlack', value: e.currentTarget.checked })}
            />
          </label>
        {/if}

        <label class="switch-row">
          <span>
            <span class="title">کاهش حرکت</span>
            <span class="sub">حرکت‌های فنری و جشن‌ها رو کمتر کن.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={prefs.calmMotion}
            disabled={busy}
            onchange={(e) => save({ key: 'calmMotion', value: e.currentTarget.checked })}
          />
        </label>
      </div>
    {/if}
  </section>
</div>

<style>
  .settings-body { display: grid; gap: var(--space-2); padding-block: var(--space-3); }
  .save-error { margin: 0; padding: var(--space-2) var(--space-3); border-radius: var(--radius-control); background: var(--md-error-container); color: var(--md-on-error-container); }
  .group { background: var(--md-surface-container-low); border-radius: var(--radius-card); overflow: hidden; }
  .group-head, .row-action {
    inline-size: 100%; display: grid; gap: 0.15rem; text-align: start;
    min-block-size: var(--target-min); padding: var(--space-3) var(--space-4);
    border: 0; background: transparent; color: inherit; cursor: pointer;
  }
  .group-panel { display: grid; gap: var(--space-3); padding: 0 var(--space-4) var(--space-4); }
  .title { font-weight: 600; font-size: 0.98rem; }
  .sub { font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .switch-row {
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
    min-block-size: var(--target-min); cursor: pointer;
  }
  .switch-row > span { display: grid; gap: 0.1rem; }
  .switch-row input { inline-size: 20px; block-size: 20px; accent-color: var(--md-primary); flex: none; }
</style>
