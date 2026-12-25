<script lang="ts">
  import type { FocusConfig } from '../../lib/domain/engine/focus-timer';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import { focusView } from '../../lib/state/focus-view.svelte';
  import { createFocusMedia, type AmbientMode } from '../../lib/services/focus-media';
  import { app } from '../../lib/state/app.svelte';

  let mode = $state<'POMODORO' | 'SINGLE'>('POMODORO');
  let ambient = $state<AmbientMode>(app.preferences.ambientNoiseMode);
  let notifNote = $state('');
  const media = createFocusMedia({ soundEnabled: () => app.preferences.soundEffectsEnabled });
  const canNotify = typeof Notification !== 'undefined';
  const ambientLabels: Record<AmbientMode, string> = { off: 'خاموش', rain: 'باران', brown: 'قهوه‌ای', white: 'سفید', wind: 'باد' };
  async function pickAmbient(next: AmbientMode) {
    ambient = next;
    await media.setAmbient(next);
  }
  async function askNotify() {
    const res = await media.requestNotificationPermission();
    notifNote = res === 'granted' ? 'اعلان فقط وقتی بجنب بازه نمایش داده می‌شود.' : 'بدون اعلان ادامه می‌دهی.';
  }
  const workMinutes = 25;
  const shortBreakMinutes = 5;
  const longBreakMinutes = 15;
  const totalRounds = 4;

  const title = $derived(focusView.target.item?.title ?? 'مطالعه آزاد پومودورو');
  const singleMinutes = $derived(Math.max(1, focusView.target.item?.estimatedMinutes ?? 25));

  async function launch() {
    const config: FocusConfig = mode === 'POMODORO'
      ? { mode: 'POMODORO', workMinutes, shortBreakMinutes, longBreakMinutes, totalRounds }
      : { mode: 'SINGLE' };
    await focusView.start(config, mode === 'POMODORO' ? workMinutes : singleMinutes);
  }
</script>

<Sheet open={focusView.launcherOpen} title="شروع تمرکز" returnFocus={focusView.returnFocus} onclose={() => focusView.closeLauncher()}>
  <div class="launcher">
    <p class="target">{title}</p>

    <div class="modes" role="group" aria-label="حالت تمرکز">
      <button type="button" class="pill" aria-pressed={mode === 'POMODORO'} onclick={() => { mode = 'POMODORO'; }}>
        پومودورو
      </button>
      <button type="button" class="pill" aria-pressed={mode === 'SINGLE'} onclick={() => { mode = 'SINGLE'; }}>
        تمرکز تکی
      </button>
    </div>

    {#if mode === 'POMODORO'}
      <ul class="details">
        <li>کار: {toPersianDigits(workMinutes)} دقیقه</li>
        <li>استراحت کوتاه: {toPersianDigits(shortBreakMinutes)} دقیقه</li>
        <li>استراحت بلند: {toPersianDigits(longBreakMinutes)} دقیقه</li>
        <li>{toPersianDigits(totalRounds)} دور = {toPersianDigits(workMinutes * totalRounds)} دقیقه تمرکز</li>
      </ul>
    {:else}
      <p class="details-note">یک بلوک {toPersianDigits(singleMinutes)} دقیقه‌ای بدون استراحت خودکار.</p>
    {/if}

    <div class="ambient" role="group" aria-label="صدای محیطی">
      {#each (['off', 'rain', 'brown', 'white', 'wind'] as const) as item (item)}
        <button type="button" class="pill small" aria-pressed={ambient === item} onclick={() => pickAmbient(item)}>
          {ambientLabels[item]}
        </button>
      {/each}
    </div>

    {#if canNotify}
      <div class="notify-row">
        <button type="button" class="pill small" onclick={askNotify}>اجازه اعلان</button>
        <button type="button" class="pill small" onclick={() => { notifNote = 'بدون اعلان ادامه می‌دهی.'; }}>بدون اعلان</button>
      </div>
      {#if notifNote}<p class="details-note" role="status">{notifNote}</p>{/if}
      <p class="details-note">اعلان‌ها فقط وقتی بجنب بازه نمایش داده می‌شوند.</p>
    {/if}

    <p class="log-note">
      {focusView.target.item ? 'زمان کار فقط روی همین وظیفه ثبت می‌شود.' : 'مطالعه آزاد در گزارش تمرکز بدون تغییر وظیفه‌ها ثبت می‌شود.'}
    </p>

    {#if focusView.error}<p class="error" role="alert">{focusView.error}</p>{/if}

    <button type="button" class="start" disabled={focusView.busy} onclick={launch}>شروع</button>
  </div>
</Sheet>

<style>
  .launcher { display: grid; gap: var(--space-3); padding-block-end: var(--space-4); }
  .target { margin: 0; font-weight: 700; font-size: 1.05rem; }
  .modes { display: flex; gap: var(--space-2); }
  .ambient, .notify-row { display: flex; flex-wrap: wrap; gap: var(--space-1); }
  .pill.small { flex: 0 1 auto; padding-inline: var(--space-3); font-size: 0.82rem; }
  .pill {
    flex: 1;
    min-block-size: var(--target-min);
    border: 1px solid var(--md-outline-variant);
    border-radius: 999px;
    background: var(--md-surface-container);
    color: var(--md-on-surface);
    font: inherit;
  }
  .pill[aria-pressed='true'] {
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    border-color: var(--md-primary);
  }
  .details { margin: 0; padding-inline-start: var(--space-4); display: grid; gap: 0.25rem; font-size: 0.9rem; }
  .details-note, .log-note { margin: 0; font-size: 0.88rem; color: var(--md-on-surface-variant); }
  .error { margin: 0; color: var(--md-error); font-size: 0.88rem; }
  .start {
    min-block-size: var(--target-min);
    border: none;
    border-radius: 999px;
    background: var(--md-primary);
    color: var(--md-on-primary);
    font: inherit;
    font-weight: 700;
  }
</style>
