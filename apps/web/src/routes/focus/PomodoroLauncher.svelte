<script lang="ts">
  import type { FocusConfig } from '../../lib/domain/engine/focus-timer';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import Icon, { type IconName } from '../../lib/ui/Icon.svelte';
  import { focusView } from '../../lib/state/focus-view.svelte';
  import { createFocusMedia, type AmbientMode } from '../../lib/services/focus-media';
  import { app } from '../../lib/state/app.svelte';

  type PresetId = 'classic' | 'deep' | 'quick';
  const presets: Array<{ id: PresetId; label: string; work: number; short: number; long: number; rounds: number }> = [
    { id: 'classic', label: 'کلاسیک', work: 25, short: 5, long: 15, rounds: 4 },
    { id: 'deep', label: 'عمیق', work: 50, short: 10, long: 20, rounds: 4 },
    { id: 'quick', label: 'سریع', work: 15, short: 3, long: 10, rounds: 4 },
  ];

  let mode = $state<'POMODORO' | 'SINGLE'>('POMODORO');
  let presetId = $state<PresetId>('classic');
  let workMinutes = $state(25);
  let shortBreakMinutes = $state(5);
  let longBreakMinutes = $state(15);
  let totalRounds = $state(4);
  let showTune = $state(false);
  let ambient = $state<AmbientMode>(app.preferences.ambientNoiseMode);
  let notifNote = $state('');

  const media = createFocusMedia({ soundEnabled: () => app.preferences.soundEffectsEnabled });
  const canNotify = typeof Notification !== 'undefined';
  const ambientItems: Array<{ id: AmbientMode; label: string; icon: IconName }> = [
    { id: 'off', label: 'خاموش', icon: 'volume-off' },
    { id: 'rain', label: 'باران', icon: 'water-drop' },
    { id: 'brown', label: 'قهوه‌ای', icon: 'graphic-eq' },
    { id: 'white', label: 'سفید', icon: 'graphic-eq' },
    { id: 'wind', label: 'باد', icon: 'air' },
  ];

  function selectPreset(id: PresetId) {
    const p = presets.find((x) => x.id === id);
    if (!p) return;
    presetId = id;
    workMinutes = p.work;
    shortBreakMinutes = p.short;
    longBreakMinutes = p.long;
    totalRounds = p.rounds;
  }

  function step(field: 'work' | 'short' | 'long' | 'rounds', delta: number) {
    if (field === 'work') workMinutes = Math.min(90, Math.max(10, workMinutes + delta));
    else if (field === 'short') shortBreakMinutes = Math.min(20, Math.max(2, shortBreakMinutes + delta));
    else if (field === 'long') longBreakMinutes = Math.min(40, Math.max(10, longBreakMinutes + delta));
    else totalRounds = Math.min(6, Math.max(2, totalRounds + delta));
  }

  async function pickAmbient(next: AmbientMode) {
    ambient = next;
    await media.setAmbient(next);
  }

  async function askNotify() {
    const res = await media.requestNotificationPermission();
    notifNote = res === 'granted' ? 'اعلان فقط وقتی بجنب بازه نمایش داده می‌شود.' : 'بدون اعلان ادامه می‌دهی.';
  }

  const title = $derived(focusView.target.item?.title ?? 'مطالعه آزاد پومودورو');
  const singleMinutes = $derived(Math.max(1, focusView.target.item?.estimatedMinutes ?? 25));
  const roundIndexes = $derived(Array.from({ length: totalRounds }, (_, i) => i));

  async function launch() {
    const config: FocusConfig = mode === 'POMODORO'
      ? { mode: 'POMODORO', workMinutes, shortBreakMinutes, longBreakMinutes, totalRounds }
      : { mode: 'SINGLE' };
    await focusView.start(config, mode === 'POMODORO' ? workMinutes : singleMinutes);
  }
</script>

<Sheet open={focusView.launcherOpen} title="شروع تمرکز" returnFocus={focusView.returnFocus} onclose={() => focusView.closeLauncher()}>
  <div class="launcher">
    <div class="hero-row">
      <span class="hero-badge" aria-hidden="true"><Icon name="timer" size={28} /></span>
      <div class="hero-copy">
        <p class="hero-title">شروع جلسه تمرکز</p>
        <p class="hero-sub">{mode === 'POMODORO' ? `${toPersianDigits(totalRounds)} دور = ${toPersianDigits(workMinutes * totalRounds)} دقیقه تمرکز` : `بلوک تکی ${toPersianDigits(singleMinutes)} دقیقه‌ای`}</p>
      </div>
    </div>

    <div class="target-chip">
      <Icon name={focusView.target.item ? 'flag' : 'sparkles'} size={16} />
      <span>{title}</span>
    </div>

    <div class="modes" role="group" aria-label="حالت تمرکز">
      <button type="button" class="seg-btn" aria-pressed={mode === 'POMODORO'} onclick={() => { mode = 'POMODORO'; }}>
        پومودورو
      </button>
      <button type="button" class="seg-btn" aria-pressed={mode === 'SINGLE'} onclick={() => { mode = 'SINGLE'; }}>
        تمرکز تکی
      </button>
    </div>

    {#if mode === 'POMODORO'}
      <div class="preset-tray" role="group" aria-label="الگوی پومودورو">
        {#each presets as preset (preset.id)}
          <button
            type="button"
            class="preset-tile"
            aria-pressed={presetId === preset.id && workMinutes === preset.work && shortBreakMinutes === preset.short && longBreakMinutes === preset.long && totalRounds === preset.rounds}
            onclick={() => selectPreset(preset.id)}
          >
            <strong>{preset.label}</strong>
            <small class="tabular-time">{toPersianDigits(preset.work)}/{toPersianDigits(preset.short)}/{toPersianDigits(preset.long)}</small>
          </button>
        {/each}
      </div>

      <button type="button" class="tune-toggle" aria-expanded={showTune} onclick={() => { showTune = !showTune; }}>
        <Icon name="tune" size={16} />
        تنظیم دستی زمان‌ها
        <Icon name={showTune ? 'expand-less' : 'expand-more'} size={18} />
      </button>

      {#if showTune}
        <div class="stepper-grid">
          <div class="stepper">
            <span class="step-label">کار</span>
            <div class="step-ctrl">
              <button type="button" aria-label="کاهش دقیقه کار" onclick={() => step('work', -5)}><Icon name="remove" size={16} /></button>
              <strong class="tabular-time">{toPersianDigits(workMinutes)}</strong>
              <button type="button" aria-label="افزایش دقیقه کار" onclick={() => step('work', 5)}><Icon name="plus" size={16} /></button>
            </div>
          </div>
          <div class="stepper">
            <span class="step-label">کوتاه</span>
            <div class="step-ctrl">
              <button type="button" aria-label="کاهش استراحت کوتاه" onclick={() => step('short', -1)}><Icon name="remove" size={16} /></button>
              <strong class="tabular-time">{toPersianDigits(shortBreakMinutes)}</strong>
              <button type="button" aria-label="افزایش استراحت کوتاه" onclick={() => step('short', 1)}><Icon name="plus" size={16} /></button>
            </div>
          </div>
          <div class="stepper">
            <span class="step-label">بلند</span>
            <div class="step-ctrl">
              <button type="button" aria-label="کاهش استراحت بلند" onclick={() => step('long', -5)}><Icon name="remove" size={16} /></button>
              <strong class="tabular-time">{toPersianDigits(longBreakMinutes)}</strong>
              <button type="button" aria-label="افزایش استراحت بلند" onclick={() => step('long', 5)}><Icon name="plus" size={16} /></button>
            </div>
          </div>
          <div class="stepper">
            <span class="step-label">دورها</span>
            <div class="step-ctrl">
              <button type="button" aria-label="کاهش تعداد دور" onclick={() => step('rounds', -1)}><Icon name="remove" size={16} /></button>
              <strong class="tabular-time">{toPersianDigits(totalRounds)}</strong>
              <button type="button" aria-label="افزایش تعداد دور" onclick={() => step('rounds', 1)}><Icon name="plus" size={16} /></button>
            </div>
          </div>
        </div>
      {/if}

      <div class="structure-panel" aria-label="ساختار دورها">
        <div class="round-bars" aria-hidden="true">
          {#each roundIndexes as i (i)}
            <span class="seg-work"></span>
            <span class={i === totalRounds - 1 ? 'seg-long' : 'seg-short'}></span>
          {/each}
        </div>
        <div class="structure-legend tabular-time">
          <span>کار: {toPersianDigits(workMinutes)} دقیقه</span>
          <span>کوتاه: {toPersianDigits(shortBreakMinutes)} دقیقه</span>
          <span>بلند: {toPersianDigits(longBreakMinutes)} دقیقه</span>
        </div>
      </div>
    {:else}
      <p class="details-note">یک بلوک {toPersianDigits(singleMinutes)} دقیقه‌ای بدون استراحت خودکار.</p>
    {/if}

    <div class="ambient" role="group" aria-label="صدای محیطی">
      {#each ambientItems as item (item.id)}
        <button type="button" class="chip-btn" aria-pressed={ambient === item.id} onclick={() => pickAmbient(item.id)}>
          <Icon name={item.icon} size={16} />
          {item.label}
        </button>
      {/each}
    </div>

    {#if canNotify}
      <div class="notify-row">
        <button type="button" class="chip-btn" onclick={askNotify}><Icon name="notifications-active" size={16} /> اجازه اعلان</button>
        <button type="button" class="chip-btn" onclick={() => { notifNote = 'بدون اعلان ادامه می‌دهی.'; }}>بدون اعلان</button>
      </div>
      {#if notifNote}<p class="details-note" role="status">{notifNote}</p>{/if}
      <p class="details-note">اعلان‌ها فقط وقتی بجنب بازه نمایش داده می‌شوند.</p>
    {/if}

    <p class="log-note">
      {focusView.target.item ? 'زمان کار فقط روی همین وظیفه ثبت می‌شود.' : 'مطالعه آزاد در گزارش تمرکز بدون تغییر وظیفه‌ها ثبت می‌شود.'}
    </p>

    {#if focusView.error}<p class="error" role="alert">{focusView.error}</p>{/if}

    <button type="button" class="start" disabled={focusView.busy} onclick={launch}>
      <Icon name="play" size={20} />
      شروع
    </button>
  </div>
</Sheet>

<style>
  .launcher { display: grid; gap: 14px; padding-inline: 4px; padding-block-end: 16px; }
  .hero-row { display: flex; align-items: center; gap: 12px; }
  .hero-badge { inline-size: 48px; block-size: 48px; border-radius: 16px; display: grid; place-items: center; background: var(--md-primary-container); color: var(--md-on-primary-container); flex: none; }
  .hero-copy { display: grid; gap: 2px; min-inline-size: 0; }
  .hero-title { margin: 0; font: var(--type-title-l); }
  .hero-sub { margin: 0; font: var(--type-body-s); color: var(--md-on-surface-variant); }

  .target-chip { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border-radius: var(--radius-chip); background: var(--md-surface-container); color: var(--md-on-surface); font: var(--type-label-l); justify-self: start; max-inline-size: 100%; overflow-wrap: anywhere; }

  .modes { display: flex; gap: 4px; padding: 4px; border-radius: 999px; background: var(--md-surface-container); }
  .seg-btn { flex: 1; min-block-size: 44px; border: none; border-radius: 999px; background: transparent; color: var(--md-on-surface-variant); font: var(--type-label-l); transition: background-color 200ms, color 200ms; }
  .seg-btn[aria-pressed='true'] { background: var(--md-primary-container); color: var(--md-on-primary-container); font-weight: 700; }

  .preset-tray { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 4px; border-radius: var(--radius-control); background: var(--md-surface-container); }
  .preset-tile { display: grid; gap: 2px; place-items: center; min-block-size: 52px; padding: 8px 6px; border: 1px solid transparent; border-radius: 14px; background: transparent; color: var(--md-on-surface); font: var(--type-label-l); transition: background-color 200ms, border-color 200ms; }
  .preset-tile small { font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .preset-tile[aria-pressed='true'] { background: var(--md-primary-container); color: var(--md-on-primary-container); border-color: color-mix(in srgb, var(--md-primary) 50%, transparent); }
  .preset-tile[aria-pressed='true'] small { color: var(--md-on-primary-container); opacity: 0.85; }

  .tune-toggle { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-block-size: 40px; border: 1px solid var(--md-outline-variant); border-radius: 999px; background: transparent; color: var(--md-on-surface-variant); font: var(--type-label-m); }
  .stepper-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .stepper { display: grid; gap: 6px; padding: 10px; border-radius: var(--radius-chip); background: var(--md-surface-container); }
  .step-label { font: var(--type-label-m); color: var(--md-on-surface-variant); text-align: center; }
  .step-ctrl { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
  .step-ctrl button { inline-size: 36px; block-size: 36px; display: grid; place-items: center; border: none; border-radius: 50%; background: var(--md-surface-container-highest); color: var(--md-on-surface); }
  .step-ctrl strong { font: var(--type-title-m); }

  .structure-panel { display: grid; gap: 8px; padding: 12px 14px; border-radius: var(--radius-control); background: var(--md-surface-container); }
  .round-bars { display: flex; gap: 6px; align-items: center; }
  .seg-work { flex: 1; block-size: 8px; border-radius: 999px; background: var(--md-primary); }
  .seg-short { flex: 0.35; block-size: 8px; border-radius: 999px; background: color-mix(in srgb, var(--md-secondary-container) 70%, transparent); }
  .seg-long { flex: 0.65; block-size: 8px; border-radius: 999px; background: var(--md-secondary-container); }
  .structure-legend { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; font: var(--type-label-s); color: var(--md-on-surface-variant); }

  .ambient, .notify-row { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip-btn { display: inline-flex; align-items: center; gap: 4px; min-block-size: 40px; padding-inline: 12px; border: 1px solid var(--md-outline-variant); border-radius: 999px; background: var(--md-surface-container); color: var(--md-on-surface); font: var(--type-label-m); }
  .chip-btn[aria-pressed='true'] { background: var(--md-primary-container); color: var(--md-on-primary-container); border-color: var(--md-primary); }

  .details-note, .log-note { margin: 0; font: var(--type-body-s); color: var(--md-on-surface-variant); }
  .error { margin: 0; color: var(--md-error); font: var(--type-body-s); }
  .start {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-block-size: 52px;
    border: none;
    border-radius: 999px;
    background: var(--md-primary);
    color: var(--md-on-primary);
    font: var(--type-label-l);
    font-weight: 700;
  }
</style>
