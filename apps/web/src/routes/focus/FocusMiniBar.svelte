<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { focusView } from '../../lib/state/focus-view.svelte';

  const record = $derived(focusView.record);
  const totalSeconds = $derived(Math.ceil(Math.max(0, focusView.remainingMs) / 1000));
  const time = $derived(
    `${toPersianDigits(String(Math.floor(totalSeconds / 60)).padStart(2, '0'))}:${toPersianDigits(String(totalSeconds % 60).padStart(2, '0'))}`,
  );
  const phaseLabel = $derived(
    record?.phase === 'SHORT_BREAK'
      ? 'استراحت کوتاه'
      : record?.phase === 'LONG_BREAK'
        ? 'استراحت بلند'
        : 'تمرکز',
  );
  const isPaused = $derived(record?.anchor.kind === 'paused');
</script>

{#if record && focusView.minimized}
  <section class="mini-bar" aria-label="نوار تمرکز فعال">
    <button type="button" class="mini-open" aria-label="باز کردن تمرکز" onclick={(event) => focusView.restore(event.currentTarget)}>
      <span class="mini-phase">{phaseLabel}</span>
      <span class="mini-time">{time}</span>
    </button>
    <button
      type="button"
      class="mini-toggle"
      disabled={focusView.busy}
      onclick={() => (isPaused ? focusView.resume() : focusView.pause())}
    >
      {isPaused ? 'ادامه' : 'توقف موقت'}
    </button>
  </section>
{/if}

<style>
  .mini-bar {
    position: fixed;
    z-index: 2;
    inset-block-end: calc(5.2rem + env(safe-area-inset-bottom));
    inset-inline: var(--space-4);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border-radius: 999px;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
  }
  .mini-open {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex: 1;
    min-block-size: var(--target-min);
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 600;
  }
  .mini-time { font-variant-numeric: tabular-nums; }
  .mini-toggle {
    min-block-size: var(--target-min);
    padding-inline: var(--space-3);
    border: none;
    border-radius: 999px;
    background: var(--md-primary);
    color: var(--md-on-primary);
    font: inherit;
    font-size: 0.85rem;
  }
</style>
