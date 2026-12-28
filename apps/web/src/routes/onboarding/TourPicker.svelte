<script lang="ts">
  import { onMount } from 'svelte';
  import {
    readTourAutoEnabled, readTourState, writeTourAutoEnabled,
    type TourSection, type TourState,
  } from '../../lib/data/guidance';
  import { app } from '../../lib/state/app.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, onselect, onclose }: {
    open: boolean;
    onselect: (section: TourSection) => void;
    onclose: () => void;
  } = $props();

  const sections: ReadonlyArray<{ id: TourSection; label: string }> = [
    { id: 'today', label: 'امروز' },
    { id: 'editor', label: 'افزودن وظیفه' },
    { id: 'calendar', label: 'تقویم' },
    { id: 'plan', label: 'برنامه‌ریز' },
    { id: 'review', label: 'جعبهٔ مرور' },
    { id: 'focus', label: 'تمرکز' },
    { id: 'analytics', label: 'آمار' },
    { id: 'story', label: 'کارت امروز' },
    { id: 'ai', label: 'دستیار' },
    { id: 'settings', label: 'تنظیمات' },
  ];

  let autoEnabled = $state(true);
  let states = $state<Partial<Record<TourSection, TourState | null>>>({});

  onMount(async () => {
    autoEnabled = await readTourAutoEnabled();
    const entries = await Promise.all(
      sections.map(async (s) => [s.id, await readTourState(s.id)] as const),
    );
    states = Object.fromEntries(entries);
  });

  async function toggleAuto(next: boolean) {
    autoEnabled = next;
    await writeTourAutoEnabled(next);
  }
</script>

<Sheet {open} title="راهنمای بخش‌ها" {onclose}>
  <div class="picker">
    <p class="lead">یک بخش رو انتخاب کن تا با هم مرورش کنیم.</p>
    <label class="auto-row">
      <span>راهنمای خودکار</span>
      <input
        type="checkbox"
        role="switch"
        checked={autoEnabled}
        onchange={(e) => void toggleAuto((e.currentTarget as HTMLInputElement).checked)}
      />
    </label>
    <ul class="tour-list">
      {#each sections as sec (sec.id)}
        <li>
          <div class="row-copy">
            <strong>{sec.label}</strong>
            {#if sec.id === 'review' && !app.webPreferences.reviewBoxEnabled}
              <small>برای دیدن این راهنما، جعبهٔ مرور رو از بخش امروز و برنامه‌ریزی روشن کن.</small>
            {/if}
          </div>
          <button
            type="button"
            class="pick-btn"
            disabled={sec.id === 'review' && !app.webPreferences.reviewBoxEnabled}
            onclick={() => onselect(sec.id)}
          >
            {states[sec.id]?.status === 'in_progress' ? 'ادامهٔ راهنما' : 'دیدن راهنما'}
          </button>
        </li>
      {/each}
    </ul>
  </div>
</Sheet>

<style>
  .picker { display: grid; gap: 12px; }
  .lead { margin: 0; font: var(--type-body-m); color: var(--md-on-surface-variant); }
  .auto-row {
    display: flex; align-items: center; justify-content: space-between;
    min-block-size: 48px; padding: 8px 14px;
    border-radius: 16px; background: var(--md-surface-container-high);
    font: var(--type-title-s);
  }
  .tour-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
  .tour-list li {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    min-block-size: 52px; padding: 10px 14px;
    border-radius: 6px; background: var(--md-surface-container-high);
  }
  .tour-list li:first-child { border-start-start-radius: 18px; border-start-end-radius: 18px; }
  .tour-list li:last-child { border-end-start-radius: 18px; border-end-end-radius: 18px; }
  .row-copy { display: grid; gap: 2px; min-inline-size: 0; }
  .row-copy strong { font: var(--type-title-s); }
  .row-copy small { font: var(--type-body-s); color: var(--md-on-surface-variant); }
  .pick-btn {
    min-block-size: 48px; padding-inline: 14px; flex: none;
    border: 0; border-radius: 999px;
    background: var(--md-primary-container); color: var(--md-on-primary-container);
    font: var(--type-label-m); font-weight: 700; cursor: pointer;
  }
  .pick-btn:disabled { opacity: 0.45; cursor: not-allowed; }
</style>
