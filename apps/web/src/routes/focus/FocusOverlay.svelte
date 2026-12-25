<script lang="ts">
  import { onMount } from 'svelte';
  import { createFocusMedia } from '../../lib/services/focus-media';
  import { app } from '../../lib/state/app.svelte';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { focusView } from '../../lib/state/focus-view.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import FocusAura from './FocusAura.svelte';
  import FocusCompleteDialog from './FocusCompleteDialog.svelte';
  import FocusRing from './FocusRing.svelte';

  const media = createFocusMedia({ soundEnabled: () => app.preferences.soundEffectsEnabled });

  onMount(() => {
    void media.acquireWakeLock();
    const onVis = () => {
      if (document.hidden) media.releaseWakeLock();
      else void media.acquireWakeLock();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      media.dispose();
    };
  });

  let lastAck = false;
  $effect(() => {
    const r = focusView.record;
    if (r && !focusView.needsAck) {
      media.setLockScreen(r, focusView.remainingMs, {
        play: () => void focusView.resume(),
        pause: () => void focusView.pause(),
        seekforward: () => void focusView.add(5),
      });
    }
    if (focusView.needsAck && !lastAck && r) {
      void media.playFinish(app.preferences.finishBellStyle);
      media.notify(r.phase);
    }
    lastAck = focusView.needsAck;
  });

  let confirmMode = $state<'finish' | 'cancel' | null>(null);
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

  async function confirmCancel() {
    confirmMode = null;
    await focusView.cancel();
  }

  async function confirmFinish() {
    confirmMode = null;
    await focusView.finishEarly();
  }
</script>

{#if record}
  <div class="focus-overlay" role="dialog" aria-modal="true" aria-label="تمرکز">
    <FocusAura {isBreak} paused={isPaused} />

    <header class="focus-head">
      <button type="button" class="icon-btn" aria-label="کوچک کردن" onclick={() => focusView.minimize()}>
        <Icon name="expand-more" size={24} />
      </button>
      <div class="focus-meta">
        <span class={isBreak ? 'phase-chip is-break' : 'phase-chip'}>{phaseLabel}</span>
        {#if record.config.mode === 'POMODORO'}
          <span class="round-label tabular-time">دور {toPersianDigits(record.round)} از {toPersianDigits(record.config.totalRounds)}</span>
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

      <FocusRing remainingMs={focusView.remainingMs} {totalMs} label={`${phaseLabel} ${record.title}`} {isBreak} paused={isPaused} />

      {#if focusView.error}<p class="focus-error" role="alert">{focusView.error}</p>{/if}

      <div class="focus-controls">
        <div class="transport-row">
          <button
            type="button"
            class="ctrl-side cancel-btn"
            aria-label="انصراف"
            disabled={focusView.busy}
            onclick={() => { confirmMode = 'cancel'; }}
          >
            <Icon name="close" size={22} />
          </button>

          <button
            type="button"
            class={isPaused ? 'morph-btn is-paused' : 'morph-btn'}
            aria-label={isPaused ? 'ادامه' : 'توقف موقت'}
            disabled={focusView.busy || focusView.needsAck}
            onclick={() => (isPaused ? focusView.resume() : focusView.pause())}
          >
            <Icon name={isPaused ? 'play' : 'pause'} size={36} />
          </button>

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
          {:else if canFinishEarly}
            <button
              type="button"
              class="ctrl-side finish-btn"
              aria-label="پایان"
              disabled={focusView.busy || focusView.needsAck}
              onclick={() => { confirmMode = 'finish'; }}
            >
              <Icon name="check" size={22} />
            </button>
          {:else}
            <span class="ctrl-placeholder" aria-hidden="true"></span>
          {/if}
        </div>

        <div class="secondary-row">
          <button type="button" class="add-pill tabular-time" disabled={focusView.busy || focusView.needsAck} onclick={() => focusView.add(1)}>+۱</button>
          <button type="button" class="add-pill tabular-time" disabled={focusView.busy || focusView.needsAck} onclick={() => focusView.add(5)}>+۵</button>
        </div>
      </div>
    </main>

    {#if confirmMode}
      <div class="confirm-scrim" role="dialog" aria-modal="true" aria-label={confirmMode === 'cancel' ? 'تأیید انصراف' : 'تأیید پایان'}>
        <div class="confirm-card">
          <p>
            {confirmMode === 'cancel'
              ? 'این جلسه بدون ثبت زمان لغو شود؟'
              : 'جلسه الان پایان یابد و زمان طی‌شده ثبت شود؟'}
          </p>
          <div class="confirm-actions">
            <button type="button" class="focus-btn" onclick={() => { confirmMode = null; }}>ادامه تمرکز</button>
            {#if confirmMode === 'cancel'}
              <button type="button" class="focus-btn danger" disabled={focusView.busy} onclick={confirmCancel}>لغو تمرکز</button>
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
  </div>
{/if}

<style>
  .focus-overlay {
    position: fixed;
    z-index: 5;
    inset: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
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

  .focus-body { position: relative; z-index: 1; flex: 1; display: grid; align-content: center; gap: 28px; text-align: center; }
  .title-block { display: grid; justify-items: center; gap: 10px; }
  .focus-title { margin: 0; font: var(--type-title-l); overflow-wrap: anywhere; }
  .round-dots { display: flex; align-items: center; gap: 6px; }
  .r-dot { inline-size: 16px; block-size: 7px; border-radius: 999px; background: var(--md-surface-container-highest); transition: inline-size 240ms ease, background-color 240ms ease; }
  .r-dot.done { background: color-mix(in srgb, var(--md-primary) 55%, transparent); }
  .r-dot.current { inline-size: 28px; background: var(--md-primary); }

  .focus-controls { display: grid; gap: 14px; justify-items: center; }
  .transport-row { display: flex; align-items: center; justify-content: center; gap: 14px; }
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
    display: grid;
    place-items: center;
    border: none;
    border-radius: 50%;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
  }
  .ctrl-side.cancel-btn { background: color-mix(in srgb, var(--md-error-container) 85%, transparent); color: var(--md-on-error-container); }
  .ctrl-side.finish-btn { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .ctrl-placeholder { inline-size: 48px; block-size: 48px; }

  .secondary-row { display: flex; justify-content: center; gap: 10px; }
  .add-pill { min-block-size: 44px; min-inline-size: 64px; padding-inline: 16px; border: 1px solid var(--md-outline-variant); border-radius: 999px; background: var(--md-surface-container-high); color: var(--md-on-surface); font: var(--type-label-l); font-weight: 700; }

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
