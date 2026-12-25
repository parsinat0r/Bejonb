<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';

  let { remainingMs, totalMs, label }: {
    remainingMs: number;
    totalMs: number;
    label: string;
  } = $props();

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const fraction = $derived(totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0);
  const offset = $derived(circumference * (1 - fraction));
  const totalSeconds = $derived(Math.ceil(Math.max(0, remainingMs) / 1000));
  const display = $derived(
    `${toPersianDigits(String(Math.floor(totalSeconds / 60)).padStart(2, '0'))}:${toPersianDigits(String(totalSeconds % 60).padStart(2, '0'))}`,
  );
</script>

<div class="ring" role="timer" aria-label={label}>
  <svg viewBox="0 0 220 220" aria-hidden="true">
    <circle class="track" cx="110" cy="110" r={radius} />
    <circle
      class="progress"
      cx="110"
      cy="110"
      r={radius}
      stroke-dasharray={circumference}
      stroke-dashoffset={offset}
    />
  </svg>
  <span class="time">{display}</span>
</div>

<style>
  .ring {
    position: relative;
    display: grid;
    place-items: center;
    inline-size: min(16rem, 72vw);
    aspect-ratio: 1;
    margin-inline: auto;
  }
  .ring > * { grid-area: 1 / 1; }
  svg { inline-size: 100%; block-size: 100%; rotate: -90deg; }
  circle { fill: none; stroke-width: 12; }
  .track { stroke: var(--md-surface-container-highest); }
  .progress { stroke: var(--md-primary); stroke-linecap: round; transition: stroke-dashoffset 0.9s linear; }
  @media (prefers-reduced-motion: reduce) {
    .progress { transition: none; }
  }
  .time { font-size: 2.6rem; font-weight: 700; font-variant-numeric: tabular-nums; }
</style>
