<script lang="ts">
  import { measureBottomBar } from '../../lib/ui/bottom-bar';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { focusView } from '../../lib/state/focus-view.svelte';
  import Icon from '../../lib/ui/Icon.svelte';

  const record = $derived(focusView.record);
  const totalMs = $derived((record?.plannedMinutes ?? 1) * 60_000);
  const elapsed = $derived(totalMs > 0 ? Math.max(0, Math.min(1, 1 - focusView.remainingMs / totalMs)) : 0);
  const dashOffset = $derived(100 * (1 - elapsed));
  const totalSeconds = $derived(Math.ceil(Math.max(0, focusView.remainingMs) / 1000));
  const time = $derived(
    `${toPersianDigits(String(Math.floor(totalSeconds / 60)).padStart(2, '0'))}:${toPersianDigits(String(totalSeconds % 60).padStart(2, '0'))}`,
  );
  const isBreak = $derived(record != null && record.phase !== 'WORK');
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
  <section {@attach measureBottomBar('mini')} class={isBreak ? 'mini-bar is-break' : 'mini-bar'} aria-label="نوار تمرکز فعال">
    <button type="button" class="mini-open" aria-label="باز کردن تمرکز" onclick={(event) => focusView.restore(event.currentTarget)}>
      <span class="mini-ring" aria-hidden="true">
        <svg viewBox="0 0 36 36">
          <circle class="m-track" cx="18" cy="18" r="15" />
          <circle class="m-fill" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="100" stroke-dashoffset={dashOffset} />
        </svg>
        <Icon name={isPaused ? 'pause' : 'timer'} size={14} />
      </span>
      <span class="mini-text">
        <span class={isBreak ? 'mini-phase is-break' : 'mini-phase'}>{phaseLabel}</span>
        <span class="mini-title">{record.title}</span>
      </span>
      <span class="mini-time tabular-time">{time}</span>
    </button>

    <button
      type="button"
      class="mini-add tabular-time"
      aria-label="افزودن یک دقیقه"
      disabled={focusView.busy}
      onclick={() => focusView.add(1)}
    >
      +۱
    </button>

    <button
      type="button"
      class="mini-toggle"
      aria-label={isPaused ? 'ادامه' : 'توقف موقت'}
      disabled={focusView.busy}
      onclick={() => (isPaused ? focusView.resume() : focusView.pause())}
    >
      <Icon name={isPaused ? 'play' : 'pause'} size={16} />
    </button>
  </section>
{/if}

<style>
  .mini-bar {
    position: fixed;
    z-index: 2;
    inset-block-end: var(--bottom-mini-start);
    inset-inline: max(16px, env(safe-area-inset-left), env(safe-area-inset-right));
    max-inline-size: 34rem;
    margin-inline: auto;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 5px 6px;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, var(--md-outline-variant) 35%, transparent);
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    box-shadow: 0 2px 6px rgb(0 0 0 / 0.18);
  }
  .mini-bar.is-break {
    background: color-mix(in srgb, var(--md-secondary-container) 42%, var(--md-surface-container-high));
    border-color: color-mix(in srgb, var(--md-secondary) 45%, transparent);
  }
  .mini-open {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1 1 auto;
    min-inline-size: 0;
    min-block-size: 48px;
    padding: 0;
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
  }
  .mini-ring {
    position: relative;
    inline-size: 36px;
    block-size: 36px;
    display: grid;
    place-items: center;
    flex: none;
    color: var(--md-primary);
  }
  .mini-bar.is-break .mini-ring { color: var(--md-secondary); }
  .mini-ring > * { grid-area: 1 / 1; }
  .mini-ring svg { inline-size: 100%; block-size: 100%; rotate: -90deg; }
  .mini-ring circle { fill: none; stroke-width: 2.5; }
  .m-track { stroke: var(--md-surface-container-highest); }
  .m-fill { stroke: currentColor; stroke-linecap: round; transition: stroke-dashoffset 1s linear; }
  .mini-text { display: flex; align-items: center; gap: 6px; min-inline-size: 0; flex: 1; }
  .mini-phase { padding: 2px 7px; border-radius: 999px; background: var(--md-primary-container); color: var(--md-on-primary-container); font: var(--type-label-s); font-weight: 700; flex: none; }
  .mini-phase.is-break { background: var(--md-secondary-container); color: var(--md-on-secondary-container); }
  .mini-title { font: var(--type-label-l); max-inline-size: 92px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mini-time { font: var(--type-label-l); font-weight: 700; flex: none; margin-inline-start: auto; }
  .mini-add {
    min-inline-size: 48px;
    min-block-size: 48px;
    padding-inline: 8px;
    border: 1px solid color-mix(in srgb, var(--md-outline-variant) 45%, transparent);
    border-radius: 999px;
    background: var(--md-surface-container);
    color: var(--md-on-surface);
    font: var(--type-label-m);
    font-weight: 700;
  }
  .mini-toggle {
    inline-size: 48px;
    block-size: 48px;
    display: grid;
    place-items: center;
    flex: none;
    border: none;
    border-radius: 50%;
    background: var(--md-primary);
    color: var(--md-on-primary);
  }
  .mini-bar.is-break .mini-toggle { background: var(--md-secondary); color: var(--md-on-secondary); }
  :global([data-calm-motion='true']) .m-fill { transition: none; }
</style>
