<script lang="ts">
  import type { ActivityHeatCell } from '../../lib/domain/engine/study-rhythm';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';

  let { weeks }: { weeks: ActivityHeatCell[][] } = $props();
  let active = $state<ActivityHeatCell | null>(null);

  const levelLabels = ['بدون فعالیت', 'کم (<۴۵)', 'متوسط (۴۵–۱۱۹)', 'خوب (۱۲۰–۲۰۹)', 'زیاد (۲۱۰+)'];
</script>

<section class="panel" aria-label="نقشه فعالیت">
  <header class="heat-head">
    <h3>نقشه فعالیت (۸ هفته)</h3>
    <div class="swatches" aria-hidden="true">
      <span>کم</span>
      <span class="sw l0"></span>
      <span class="sw l1"></span>
      <span class="sw l2"></span>
      <span class="sw l3"></span>
      <span class="sw l4"></span>
      <span>زیاد</span>
    </div>
  </header>
  <div class="heat-grid">
    {#each weeks as week, w (w)}
      {#each week as cell (cell.localDate)}
        <button
          type="button"
          class={['cell', `l${cell.level}`, { future: cell.isFuture }]}
          data-heat-date={cell.localDate}
          aria-label={`${cell.shortJalali}، ${toPersianDigits(cell.completedTasks)} وظیفه، ${formatDuration(cell.focusMinutes)}، سطح ${toPersianDigits(cell.level)}`}
          onclick={() => { active = cell; }}
          onfocus={() => { active = cell; }}
        ></button>
      {/each}
    {/each}
  </div>
  <p class="legend">آستانه‌ها: کمتر از ۴۵ · ۴۵ تا ۱۱۹ · ۱۲۰ تا ۲۰۹ · ۲۱۰+ (امتیاز = وظیفه × ۲۵ + دقیقه تمرکز)</p>
  {#if active}
    <p class="detail" role="status" aria-label="جزئیات روز">
      {active.shortJalali}: {toPersianDigits(active.completedTasks)} وظیفه · {formatDuration(active.focusMinutes)} · {levelLabels[active.level]}
    </p>
  {/if}
</section>

<style>
  .panel { display: grid; gap: 10px; padding: 16px; border-radius: var(--radius-card); background: var(--md-surface-container-low); }
  .heat-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  h3 { margin: 0; font: var(--type-title-s); }
  .swatches { display: inline-flex; align-items: center; gap: 4px; font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .sw { inline-size: 10px; block-size: 10px; border-radius: 3px; background: color-mix(in srgb, var(--md-surface-container-highest) 72%, transparent); }
  .sw.l1 { background: color-mix(in srgb, var(--md-primary) 25%, transparent); }
  .sw.l2 { background: color-mix(in srgb, var(--md-primary) 48%, transparent); }
  .sw.l3 { background: color-mix(in srgb, var(--md-primary) 74%, transparent); }
  .sw.l4 { background: var(--md-primary); }
  .heat-grid {
    display: grid;
    grid-auto-flow: column;
    grid-template-rows: repeat(7, 18px);
    grid-auto-columns: minmax(0, 1fr);
    column-gap: 6px;
    row-gap: 4px;
  }
  .cell {
    inline-size: 100%;
    block-size: 18px;
    padding: 0;
    border: none;
    border-radius: 5px;
    background: color-mix(in srgb, var(--md-surface-container-highest) 72%, transparent);
    cursor: pointer;
  }
  .cell.l1 { background: color-mix(in srgb, var(--md-primary) 25%, transparent); }
  .cell.l2 { background: color-mix(in srgb, var(--md-primary) 48%, transparent); }
  .cell.l3 { background: color-mix(in srgb, var(--md-primary) 74%, transparent); }
  .cell.l4 { background: var(--md-primary); }
  .cell.future { background: color-mix(in srgb, var(--md-surface-container-highest) 28%, transparent); }
  .legend, .detail { margin: 0; font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .detail { color: var(--md-on-surface); font-weight: 600; }
</style>
