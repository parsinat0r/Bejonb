<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';

  let { remainingMs, totalMs, label, isBreak = false, paused = false }: {
    remainingMs: number;
    totalMs: number;
    label: string;
    isBreak?: boolean;
    paused?: boolean;
  } = $props();

  const radius = 94;
  // Elapsed progress clockwise from 12 o'clock (0 -> 1)
  const elapsedFraction = $derived(
    totalMs > 0 ? Math.max(0, Math.min(1, 1 - remainingMs / totalMs)) : 0,
  );
  const dashOffset = $derived(100 * (1 - elapsedFraction));
  const totalSeconds = $derived(Math.ceil(Math.max(0, remainingMs) / 1000));
  const display = $derived(
    `${toPersianDigits(String(Math.floor(totalSeconds / 60)).padStart(2, '0'))}:${toPersianDigits(String(totalSeconds % 60).padStart(2, '0'))}`,
  );
</script>

<div class={isBreak ? 'ring is-break' : 'ring'} role="timer" aria-label={label}>
  <svg viewBox="0 0 220 220" aria-hidden="true">
    <circle class="track" cx="110" cy="110" r={radius} />
    <circle
      class={paused ? 'progress is-paused' : 'progress'}
      cx="110"
      cy="110"
      r={radius}
      pathLength="100"
      stroke-dasharray="100"
      stroke-dashoffset={dashOffset}
    />
  </svg>
  <span class="time tabular-time">{display}</span>
</div>

<style>
  .ring {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
    inline-size: 100%;
    block-size: 100%;
    aspect-ratio: 1;
    margin-inline: auto;
  }
  .ring > * { grid-area: 1 / 1; }
  svg { inline-size: 100%; block-size: 100%; rotate: -90deg; }
  circle { fill: none; stroke-width: 12; }
  .track { stroke: var(--md-surface-container-highest); }
  .progress {
    stroke: var(--md-primary);
    stroke-linecap: round;
    transition: stroke-dashoffset 1s linear, stroke 420ms ease;
  }
  .is-break .progress { stroke: var(--md-secondary); }
  .progress.is-paused { transition: stroke 420ms ease; }
  :global([data-calm-motion='true']) .progress { transition: none; }
  @media (prefers-reduced-motion: reduce) {
    .progress { transition: none; }
  }
  .time {
    font-size: 3.25rem;
    line-height: 1.15;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--md-on-surface);
  }
</style>
