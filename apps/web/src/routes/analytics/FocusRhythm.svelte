<script lang="ts">
  import type { FocusDayBar } from '../../lib/domain/engine/study-rhythm';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';

  let { bars, totalMinutes }: { bars: FocusDayBar[]; totalMinutes: number } = $props();
  const max = $derived(Math.max(1, ...bars.map((b) => b.minutes)));
</script>

<section class="panel" aria-label="تمرکز ثبت‌شده">
  <header class="panel-head">
    <h3>تمرکز ثبت‌شده</h3>
    <span class="total tabular-time">{formatDuration(totalMinutes)}</span>
  </header>
  <ul class="bars">
    {#each bars as bar (bar.localDate)}
      <li
        class={bar.isToday ? 'col today' : 'col'}
        aria-label={`${bar.weekdayShort}${bar.isToday ? ' (امروز)' : ''}، ${formatDuration(bar.minutes)}`}
      >
        <span class="val tabular-time">{bar.minutes > 0 ? toPersianDigits(bar.minutes) : '—'}</span>
        <span class="plot" aria-hidden="true">
          {#if bar.minutes > 0}
            <span
              class="fill"
              style:--ratio={Math.max(0.08, bar.minutes / max)}
            ></span>
          {:else}
            <span class="zero-dash"></span>
          {/if}
        </span>
        <span class="wd">{bar.weekdayShort}</span>
      </li>
    {/each}
  </ul>
</section>

<style>
  .panel {
    display: grid;
    gap: 14px;
    padding: 18px;
    border-radius: var(--radius-hero);
    background: var(--md-surface-container-high);
  }
  .panel-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  h3 { margin: 0; font: var(--type-title-m); }
  .total { font: var(--type-label-l); color: var(--md-primary); font-weight: 700; }
  .bars {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 6px;
    align-items: end;
  }
  .col { display: grid; justify-items: center; gap: 6px; }
  .val { font: var(--type-label-s); color: var(--md-on-surface-variant); min-block-size: 1.2em; }
  .col.today .val { color: var(--md-primary); font-weight: 700; }
  .plot {
    inline-size: 100%;
    block-size: 108px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }
  .fill {
    display: block;
    inline-size: min(22px, 80%);
    block-size: calc(var(--ratio, 0.08) * 100%);
    border-radius: 999px;
    background: color-mix(in srgb, var(--md-primary) 45%, transparent);
    transform-origin: bottom center;
    animation: bar-grow 260ms cubic-bezier(0.2, 0.9, 0.3, 1);
  }
  .col.today .fill { background: var(--md-primary); }
  .zero-dash {
    inline-size: 16px;
    block-size: 3px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--md-outline-variant) 55%, transparent);
  }
  .wd { font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .col.today .wd { color: var(--md-on-surface); font-weight: 700; }

  @keyframes bar-grow {
    from { transform: scaleY(0); }
    to { transform: scaleY(1); }
  }
  :global([data-calm-motion='true']) .fill { animation: none; }
</style>
