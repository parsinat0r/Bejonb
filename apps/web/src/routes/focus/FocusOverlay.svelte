<script lang="ts">
  import { onMount } from 'svelte';
  import { createFocusMedia } from '../../lib/services/focus-media';
  import { app } from '../../lib/state/app.svelte';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { focusView } from '../../lib/state/focus-view.svelte';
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
  const totalMs = $derived((record?.plannedMinutes ?? 1) * 60_000);
  const elapsedMs = $derived(Math.max(0, totalMs - focusView.remainingMs));
  const canFinishEarly = $derived(elapsedMs >= 60_000);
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
    <header class="focus-head">
      <button type="button" class="focus-btn" onclick={() => focusView.minimize()}>کوچک کردن</button>
      <div class="focus-meta">
        <span>{phaseLabel}</span>
        {#if record.config.mode === 'POMODORO'}
          <span>دور {toPersianDigits(record.round)} از {toPersianDigits(record.config.totalRounds)}</span>
        {/if}
      </div>
      <button type="button" class="focus-btn danger" disabled={focusView.busy} onclick={() => { confirmMode = 'cancel'; }}>
        انصراف
      </button>
    </header>

    <main class="focus-body">
      <h2 class="focus-title">{record.title}</h2>
      <FocusRing remainingMs={focusView.remainingMs} {totalMs} label={`${phaseLabel} ${record.title}`} />

      {#if focusView.error}<p class="focus-error" role="alert">{focusView.error}</p>{/if}

      <div class="focus-controls">
        <button
          type="button"
          class="primary-btn"
          disabled={focusView.busy || focusView.needsAck}
          onclick={() => (isPaused ? focusView.resume() : focusView.pause())}
        >
          {isPaused ? 'ادامه' : 'توقف موقت'}
        </button>

        <div class="secondary-row">
          <button type="button" class="focus-btn" disabled={focusView.busy || focusView.needsAck} onclick={() => focusView.add(1)}>+۱</button>
          <button type="button" class="focus-btn" disabled={focusView.busy || focusView.needsAck} onclick={() => focusView.add(5)}>+۵</button>
          {#if record.phase !== 'WORK'}
            <button type="button" class="focus-btn" disabled={focusView.busy} onclick={() => focusView.skip()}>رد کردن استراحت</button>
          {:else if canFinishEarly}
            <button type="button" class="focus-btn" disabled={focusView.busy || focusView.needsAck} onclick={() => { confirmMode = 'finish'; }}>پایان</button>
          {/if}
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
    padding-block-start: max(var(--space-4), env(safe-area-inset-top));
    padding-block-end: max(var(--space-6), env(safe-area-inset-bottom));
    padding-inline: max(var(--space-4), env(safe-area-inset-left), env(safe-area-inset-right));
    background: var(--md-background);
    color: var(--md-on-background);
  }
  .focus-head { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
  .focus-meta { display: flex; flex-direction: column; align-items: center; font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .focus-body { flex: 1; display: grid; align-content: center; gap: var(--space-5); text-align: center; }
  .focus-title { margin: 0; font-size: 1.2rem; overflow-wrap: anywhere; }
  .focus-controls { display: grid; gap: var(--space-3); justify-items: center; }
  .secondary-row { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); }
  .primary-btn, .focus-btn {
    min-block-size: var(--target-min);
    min-inline-size: var(--target-min);
    padding-inline: var(--space-4);
    border-radius: 999px;
    font: inherit;
    font-weight: 600;
  }
  .primary-btn { border: none; background: var(--md-primary); color: var(--md-on-primary); }
  .focus-btn { border: 1px solid var(--md-outline-variant); background: var(--md-surface-container); color: var(--md-on-surface); }
  .focus-btn.danger { color: var(--md-error); }
  .focus-error { margin: 0; color: var(--md-error); font-size: 0.9rem; }
  .confirm-scrim { position: fixed; inset: 0; z-index: 6; display: grid; place-items: center; padding: var(--space-4); background: rgba(0, 0, 0, 0.45); }
  .confirm-card { display: grid; gap: var(--space-3); padding: var(--space-4); border-radius: var(--radius-hero); background: var(--md-surface-container-high); color: var(--md-on-surface); max-inline-size: 22rem; }
  .confirm-card p { margin: 0; }
  .confirm-actions { display: flex; justify-content: flex-end; gap: var(--space-2); }
</style>
