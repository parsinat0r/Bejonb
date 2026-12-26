<script lang="ts">
  import type { FocusDayBar } from '../../lib/domain/engine/study-rhythm';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';
  import Icon from '../../lib/ui/Icon.svelte';

  let { bars, totalMinutes, rangeLabel, onshift }: {
    bars: FocusDayBar[];
    totalMinutes: number;
    rangeLabel?: string;
    onshift?: (delta: number) => void;
  } = $props();
  const max = $derived(Math.max(1, ...bars.map((b) => b.minutes)));
</script>

<section class="panel" aria-label="تمرکز ثبت‌شده در این ۷ روز">
  <header class="panel-head">
    <div class="title-block">
      <h3>تمرکز ثبت‌شده در این ۷ روز</h3>
      {#if rangeLabel}<span class="range tabular-time">{rangeLabel}</span>{/if}
    </div>
    <span class="total tabular-time">{formatDuration(totalMinutes)}</span>
  </header>
  {#if onshift}
    <div class="week-nav" role="group" aria-label="جابه‌جایی هفته">
      <button type="button" class="nav-disc" aria-label="هفته قبل" onclick={() => onshift(-1)}>
        <Icon name="chevron-right" size={20} />
      </button>
      <span class="range-inline tabular-time">{rangeLabel}</span>
      <button type="button" class="nav-disc" aria-label="هفته بعد" onclick={() => onshift(1)}>
        <Icon name="chevron-left" size={20} />
      </button>
    </div>
  {/if}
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
  .panel-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  .title-block { display: grid; gap: 2px; min-inline-size: 0; }
  h3 { margin: 0; font: var(--type-title-m); }
  .range { font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .week-nav { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 4px; border-radius: 999px; background: var(--md-surface-container-low); }
  .nav-disc { min-inline-size: 48px; min-block-size: 48px; display: grid; place-items: center; border: none; border-radius: 50%; background: var(--md-surface-container-high); color: var(--md-on-surface); cursor: pointer; }
  .range-inline { padding-inline: 6px; font: var(--type-label-m); color: var(--md-on-surface-variant); text-align: center; }
  .total { font: var(--type-label-l); color: var(--md-primary); font-weight: 700; flex: none; }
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
