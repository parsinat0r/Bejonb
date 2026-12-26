<script lang="ts">
  import { onMount } from 'svelte';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { focusView } from '../../lib/state/focus-view.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import FocusAura from './FocusAura.svelte';
  import FocusCompleteDialog from './FocusCompleteDialog.svelte';
  import FocusRing from './FocusRing.svelte';
  import FocusSoundPicker from './FocusSoundPicker.svelte';

  const ambientLabels: Record<string, string> = {
    off: 'خاموش',
    rain: 'باران',
    brown: 'قهوه‌ای',
    white: 'سفید',
    wind: 'باد',
  };

  onMount(() => {
    focusView.acquireWakeLock();
    const onVis = () => {
      if (document.hidden) focusView.releaseWakeLock();
      else focusView.acquireWakeLock();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      focusView.releaseWakeLock();
    };
  });

  let confirmMode = $state<'finish' | 'cancel' | null>(null);
  let soundOpen = $state(false);
  let soundTrigger = $state<HTMLElement | null>(null);
  const record = $derived(focusView.record);
  const isPaused = $derived(record?.anchor.kind === 'paused');
  const isBreak = $derived(record != null && record.phase !== 'WORK');
  const totalMs = $derived((record?.plannedMinutes ?? 1) * 60_000);
  const elapsedMs = $derived(Math.max(0, totalMs - focusView.remainingMs));
  const canFinishEarly = $derived(elapsedMs >= 60_000);
  const roundCount = $derived(record?.config.mode === 'POMODORO' ? record.config.totalRounds : 0);
  const roundIndexes = $derived(Array.from({ length: roundCount }, (_, i) => i + 1));
  const phaseLabel = $derived(
    record?.phase === 'SHORT_BREAK'
      ? 'استراحت کوتاه'
      : record?.phase === 'LONG_BREAK'
        ? 'استراحت بلند'
        : 'تمرکز',
  );
  const soundLabel = $derived(ambientLabels[focusView.ambient] ?? 'خاموش');

  $effect(() => {
    if (focusView.needsAck && confirmMode) confirmMode = null;
  });

  async function confirmCancel() {
    confirmMode = null;
    await focusView.cancel();
  }

  async function confirmFinish() {
    confirmMode = null;
    await focusView.finishEarly();
  }
</script>

<svelte:window onkeydown={(event) => {
  if (confirmMode && event.key === 'Escape') {
    event.preventDefault();
    confirmMode = null;
  }
}} />

{#if record}
  <div class="focus-overlay" role="dialog" aria-modal="true" aria-label="تمرکز">
    <FocusAura {isBreak} paused={isPaused} layer="wash" />

    <header class="focus-head">
      <button type="button" class="icon-btn" aria-label="کوچک کردن" onclick={() => focusView.minimize()}>
        <Icon name="expand-more" size={24} />
      </button>
      <div class="focus-meta">
        <span class={isBreak ? 'phase-chip is-break' : 'phase-chip'}>{phaseLabel}</span>
        {#if record.config.mode === 'POMODORO'}
          <span class="round-label tabular-fa">دور {toPersianDigits(record.round)} از {toPersianDigits(record.config.totalRounds)}</span>
        {/if}
      </div>
      <span class="head-spacer" aria-hidden="true"></span>
    </header>

    <main class="focus-body">
      <div class="title-block">
        <h2 class="focus-title">{record.title}</h2>
        {#if roundIndexes.length > 0}
          <div class="round-dots" aria-hidden="true">
            {#each roundIndexes as r (r)}
              <span class={r === record.round ? 'r-dot current' : r < record.round ? 'r-dot done' : 'r-dot'}></span>
            {/each}
          </div>
        {/if}
      </div>

      <div class="timer-stage">
        <FocusAura {isBreak} paused={isPaused} layer="blob" />
        <FocusRing remainingMs={focusView.remainingMs} {totalMs} label={`${phaseLabel} ${record.title}`} {isBreak} paused={isPaused} />
      </div>

      <div class="sound-controls">
        <button
          type="button"
          class="sound-chip"
          aria-label={`صدای پس‌زمینه: ${soundLabel}`}
          onclick={(event) => { soundTrigger = event.currentTarget; soundOpen = true; }}
        >
          <Icon name={focusView.ambient === 'off' ? 'volume-off' : 'graphic-eq'} size={18} />
          <span>{soundLabel}</span>
        </button>
        <button
          type="button"
          class="sound-chip"
          aria-pressed={focusView.soundMuted}
          onclick={() => void focusView.toggleMute()}
        >
          <Icon name={focusView.soundMuted ? 'volume-off' : 'volume-up'} size={18} />
          <span>{focusView.soundMuted ? 'پخش صدا' : 'بی‌صدا'}</span>
        </button>
      </div>
      {#if focusView.soundError}<p class="focus-error" role="alert">{focusView.soundError}</p>{/if}

      {#if focusView.notice}<p class="focus-error" role="status">{focusView.notice}</p>{/if}
      {#if focusView.error}<p class="focus-error" role="alert">{focusView.error}</p>{/if}

      <div class="focus-controls">
        <div class="transport-row">
          <div class="ctrl-col">
            <button
              type="button"
              class="ctrl-side cancel-btn"
              aria-label="لغو"
              disabled={focusView.busy}
              onclick={() => { confirmMode = 'cancel'; }}
            >
              <Icon name="close" size={22} />
            </button>
            <span class="ctrl-caption">لغو</span>
          </div>

          <div class="ctrl-col">
            <button
              type="button"
              class={isPaused ? 'morph-btn is-paused' : 'morph-btn'}
              aria-label={isPaused ? 'ادامه' : 'مکث'}
              disabled={focusView.busy || focusView.needsAck}
              onclick={() => (isPaused ? focusView.resume() : focusView.pause())}
            >
              <Icon name={isPaused ? 'play' : 'pause'} size={36} />
            </button>
            <span class="ctrl-caption">{isPaused ? 'ادامه' : 'مکث'}</span>
          </div>

          <div class="ctrl-col">
            {#if record.phase !== 'WORK'}
              <button
                type="button"
                class="ctrl-side"
                aria-label="رد کردن استراحت"
                disabled={focusView.busy}
                onclick={() => focusView.skip()}
              >
                <Icon name="skip-next" size={22} />
              </button>
              <span class="ctrl-caption">رد کردن</span>
            {:else}
              <button
                type="button"
                class="ctrl-side finish-btn"
                aria-label="پایان و ثبت"
                aria-describedby={!canFinishEarly ? 'early-finish-hint' : undefined}
                disabled={focusView.busy || focusView.needsAck || !canFinishEarly}
                onclick={() => { confirmMode = 'finish'; }}
              >
                <Icon name="check" size={22} />
              </button>
              <span class="ctrl-caption">پایان و ثبت</span>
            {/if}
          </div>
        </div>

        {#if record.phase === 'WORK' && !canFinishEarly}
          <p id="early-finish-hint" class="hint-note">بعد از یک دقیقه می‌تونی ثبت کنی</p>
        {/if}

        <div class="secondary-row">
          <button type="button" class="add-pill tabular-time" aria-label="افزودن یک دقیقه" disabled={focusView.busy || focusView.needsAck} onclick={() => focusView.add(1)}>+۱</button>
          <button type="button" class="add-pill tabular-time" aria-label="افزودن پنج دقیقه" disabled={focusView.busy || focusView.needsAck} onclick={() => focusView.add(5)}>+۵</button>
        </div>
      </div>
    </main>

    {#if confirmMode}
      <div class="confirm-scrim" role="dialog" aria-modal="true" aria-label={confirmMode === 'cancel' ? 'تأیید لغو' : 'تأیید پایان'}>
        <div class="confirm-card">
          <p>
            {confirmMode === 'cancel'
              ? 'جلسه رو بدون ثبت زمان لغو می‌کنی؟'
              : 'جلسه رو تموم می‌کنی و زمان گذشته رو ثبت می‌کنی؟'}
          </p>
          <div class="confirm-actions">
            <button type="button" class="focus-btn" onclick={() => { confirmMode = null; }}>ادامه تمرکز</button>
            {#if confirmMode === 'cancel'}
              <button type="button" class="focus-btn danger" disabled={focusView.busy} onclick={confirmCancel}>لغو بدون ثبت</button>
            {:else}
              <button type="button" class="primary-btn" disabled={focusView.busy} onclick={confirmFinish}>ثبت و پایان</button>
            {/if}
          </div>
        </div>
      </div>
    {/if}

    {#if focusView.needsAck}
      <FocusCompleteDialog
        open={focusView.needsAck}
        {record}
        busy={focusView.busy}
        error={focusView.error}
        onclose={() => focusView.acknowledge()}
      />
    {/if}

    <FocusSoundPicker open={soundOpen} returnFocus={soundTrigger} onclose={() => { soundOpen = false; }} />
  </div>
{/if}

<style>
  .focus-overlay {
    position: fixed;
    z-index: 5;
    inset: 0;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    padding-block-start: max(16px, env(safe-area-inset-top));
    padding-block-end: max(24px, env(safe-area-inset-bottom));
    padding-inline: max(20px, env(safe-area-inset-left), env(safe-area-inset-right));
    background: var(--md-background);
    color: var(--md-on-background);
  }
  .focus-head { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .head-spacer { inline-size: 48px; }
  .icon-btn { inline-size: 48px; block-size: 48px; display: grid; place-items: center; border: none; border-radius: 50%; background: var(--md-surface-container-high); color: var(--md-on-surface); }
  .focus-meta { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .phase-chip { padding: 4px 14px; border-radius: 999px; background: var(--md-primary-container); color: var(--md-on-primary-container); font: var(--type-label-m); font-weight: 700; transition: background-color 420ms ease, color 420ms ease; }
  .phase-chip.is-break { background: var(--md-secondary-container); color: var(--md-on-secondary-container); }
  .round-label { font: var(--type-label-s); color: var(--md-on-surface-variant); }

  .focus-body { position: relative; z-index: 1; flex: 1; display: grid; align-content: center; justify-items: center; gap: 18px; text-align: center; padding-block: 12px; }
  .title-block { display: grid; justify-items: center; gap: 10px; }
  .focus-title { margin: 0; font: var(--type-title-l); overflow-wrap: anywhere; }
  .round-dots { display: flex; align-items: center; gap: 6px; }
  .r-dot { inline-size: 16px; block-size: 7px; border-radius: 999px; background: var(--md-surface-container-highest); transition: inline-size 240ms ease, background-color 240ms ease; }
  .r-dot.done { background: color-mix(in srgb, var(--md-primary) 55%, transparent); }
  .r-dot.current { inline-size: 28px; background: var(--md-primary); }

  .timer-stage {
    position: relative;
    display: grid;
    place-items: center;
    inline-size: clamp(160px, min(78vw, calc(100dvh - 380px)), 300px);
    aspect-ratio: 1;
    margin-inline: auto;
  }
  .timer-stage > :global(*) {
    grid-area: 1 / 1;
  }

  .sound-controls { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px; }
  .sound-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 48px;
    padding-inline: 14px;
    border: 1px solid var(--md-outline-variant);
    border-radius: 999px;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    font: var(--type-label-m);
  }
  .sound-chip[aria-pressed='true'] {
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
    border-color: transparent;
  }

  .focus-controls { display: grid; gap: 12px; justify-items: center; }
  .transport-row { display: flex; align-items: flex-start; justify-content: center; gap: 18px; }
  .ctrl-col { display: grid; justify-items: center; gap: 4px; min-inline-size: 64px; }
  .ctrl-caption { font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .morph-btn {
    inline-size: 72px;
    block-size: 72px;
    display: grid;
    place-items: center;
    border: none;
    border-radius: 22px;
    background: var(--md-primary);
    color: var(--md-on-primary);
    transition: border-radius 240ms cubic-bezier(0.2, 0.9, 0.3, 1);
  }
  .morph-btn.is-paused { border-radius: 50%; }
  .ctrl-side {
    inline-size: 48px;
    block-size: 48px;
    margin-block-start: 12px;
    display: grid;
    place-items: center;
    border: none;
    border-radius: 50%;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
  }
  .ctrl-side:disabled { opacity: 0.45; }
  .ctrl-side.cancel-btn { background: color-mix(in srgb, var(--md-error-container) 85%, transparent); color: var(--md-on-error-container); }
  .ctrl-side.finish-btn { background: var(--md-primary-container); color: var(--md-on-primary-container); }

  .hint-note { margin: 0; font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .secondary-row { display: flex; justify-content: center; gap: 10px; }
  .add-pill { min-block-size: 48px; min-inline-size: 64px; padding-inline: 16px; border: 1px solid var(--md-outline-variant); border-radius: 999px; background: var(--md-surface-container-high); color: var(--md-on-surface); font: var(--type-label-l); font-weight: 700; }

  .primary-btn, .focus-btn {
    min-block-size: var(--target-min);
    min-inline-size: var(--target-min);
    padding-inline: var(--space-4);
    border-radius: 999px;
    font: var(--type-label-l);
    font-weight: 600;
  }
  .primary-btn { border: none; background: var(--md-primary); color: var(--md-on-primary); }
  .focus-btn { border: 1px solid var(--md-outline-variant); background: var(--md-surface-container); color: var(--md-on-surface); }
  .focus-btn.danger { color: var(--md-error); }
  .focus-error { margin: 0; color: var(--md-error); font: var(--type-body-s); }
  .confirm-scrim { position: fixed; inset: 0; z-index: 6; display: grid; place-items: center; padding: 16px; background: rgba(0, 0, 0, 0.32); }
  .confirm-card { display: grid; gap: 12px; padding: 20px; border-radius: var(--radius-hero); background: var(--md-surface-container-high); color: var(--md-on-surface); max-inline-size: 22rem; }
  .confirm-card p { margin: 0; font: var(--type-body-m); }
  .confirm-actions { display: flex; justify-content: flex-end; gap: 8px; }
</style>
