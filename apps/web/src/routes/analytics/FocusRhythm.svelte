<script lang="ts">
  import type { FocusDayBar } from '../../lib/domain/engine/study-rhythm';
  import { formatDuration } from '../../lib/domain/text/duration';

  let { bars, totalMinutes }: { bars: FocusDayBar[]; totalMinutes: number } = $props();
  const max = $derived(Math.max(1, ...bars.map((b) => b.minutes)));
</script>

<section class="panel" aria-label="تمرکز ثبت‌شده">
  <header class="panel-head">
    <h3>تمرکز ثبت‌شده</h3>
    <span>{formatDuration(totalMinutes)}</span>
  </header>
  <ul class="bars">
    {#each bars as bar (bar.localDate)}
      <li class={{ today: bar.isToday }}>
        <span class="wd">{bar.weekdayShort}{bar.isToday ? ' (امروز)' : ''}</span>
        <span class="track" aria-hidden="true">
          <span class="fill" style:--ratio={bar.minutes / max}></span>
        </span>
        <span class="val">{formatDuration(bar.minutes)}</span>
      </li>
    {/each}
  </ul>
</section>

<style>
  .panel { display: grid; gap: var(--space-2); padding: var(--space-3); border-radius: var(--radius-card); background: var(--md-surface-container-low); }
  .panel-head { display: flex; justify-content: space-between; align-items: center; gap: var(--space-2); }
  h3 { margin: 0; font-size: 0.95rem; }
  .bars { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-2); }
  .bars li { display: grid; grid-template-columns: 4.5rem 1fr auto; align-items: center; gap: var(--space-2); font-size: 0.85rem; }
  .bars li.today { font-weight: 700; }
  .track { block-size: 0.65rem; border-radius: 999px; background: var(--md-surface-container-highest); overflow: hidden; }
  .fill { display: block; block-size: 100%; inline-size: calc(var(--ratio, 0) * 100%); border-radius: 999px; background: var(--md-primary); }
  .val { color: var(--md-on-surface-variant); font-variant-numeric: tabular-nums; }
</style>
