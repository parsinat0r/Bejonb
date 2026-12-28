<script lang="ts">
  import type { ActivityHeatCell } from '../../lib/domain/engine/study-rhythm';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';

  let { weeks }: { weeks: ActivityHeatCell[][] } = $props();
  let selectedWeek = $state<number | null>(null);
  const weekIndex = $derived(selectedWeek != null && selectedWeek < weeks.length ? selectedWeek : Math.max(0, weeks.length - 1));
  const activeWeek = $derived(weeks[weekIndex] ?? []);
  const firstLabel = $derived(weeks[0]?.[0]?.shortJalali ?? '');
  const lastLabel = $derived.by(() => {
    const last = weeks[weeks.length - 1];
    return last?.[last.length - 1]?.shortJalali ?? '';
  });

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
  <div class="heat-bounds">
    <span class="tabular-fa">{firstLabel} تا {lastLabel}</span>
    <span>شنبه تا جمعه (از بالا به پایین)</span>
  </div>
  <div class="heat-grid" aria-hidden="true">
    {#each weeks as week, w (w)}
      {#each week as cell (cell.localDate)}
        <span class={['cell', `l${cell.level}`, { future: cell.isFuture }]} data-heat-date={cell.localDate}></span>
      {/each}
    {/each}
  </div>
  <details class="score-info">
    <summary>امتیاز چطور حساب می‌شه؟</summary>
    <p>
      امتیاز هر روز = وظیفه × <bdi dir="ltr">25</bdi> + دقیقه تمرکز.
      سطح‌ها: کمتر از <bdi dir="ltr">45</bdi> · <bdi dir="ltr">45</bdi> تا <bdi dir="ltr">119</bdi> · <bdi dir="ltr">120</bdi> تا <bdi dir="ltr">209</bdi> · <bdi dir="ltr">210+</bdi>.
    </p>
  </details>
  <details class="day-details">
    <summary data-tour="stats-days">جزئیات روزها</summary>
    <div class="week-picker">
      <button type="button" class="wk-btn" disabled={weekIndex <= 0} aria-label="هفته قبل در نقشه" onclick={() => { selectedWeek = weekIndex - 1; }}>قبلی</button>
      <span class="wk-label tabular-fa">هفته {toPersianDigits(weekIndex + 1)} از {toPersianDigits(weeks.length)}</span>
      <button type="button" class="wk-btn" disabled={weekIndex >= weeks.length - 1} aria-label="هفته بعد در نقشه" onclick={() => { selectedWeek = weekIndex + 1; }}>بعدی</button>
    </div>
    <ul class="day-list" aria-label="جزئیات هفت روز">
      {#each activeWeek as cell (cell.localDate)}
        <li class="day-row" data-heat-detail={cell.localDate}>
          <span class="day-date tabular-fa">{cell.shortJalali}</span>
          <span class="day-meta">
            {#if cell.isFuture}
              در پیش
            {:else}
              {toPersianDigits(cell.completedTasks)} وظیفه · {formatDuration(cell.focusMinutes)}
            {/if}
          </span>
          <span class={['day-lvl', `l${cell.level}`, { future: cell.isFuture }]}>
            {cell.isFuture ? 'آینده' : levelLabels[cell.level]}
          </span>
        </li>
      {/each}
    </ul>
  </details>
</section>

<style>
  .panel { display: grid; gap: 10px; padding: 16px; border-radius: var(--radius-card); background: var(--md-surface-container-low); }
  .heat-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  h3 { margin: 0; font: var(--type-title-s); }
  .heat-bounds { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .swatches { display: inline-flex; align-items: center; gap: 4px; font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .sw { inline-size: 10px; block-size: 10px; border-radius: 3px; background: color-mix(in srgb, var(--md-surface-container-highest) 72%, transparent); }
  .sw.l1 { background: color-mix(in srgb, var(--md-primary) 25%, transparent); }
  .sw.l2 { background: color-mix(in srgb, var(--md-primary) 48%, transparent); }
  .sw.l3 { background: color-mix(in srgb, var(--md-primary) 74%, transparent); }
  .sw.l4 { background: var(--md-primary); }
  .heat-grid {
    display: grid;
    grid-auto-flow: column;
    grid-template-rows: repeat(7, 16px);
    grid-auto-columns: minmax(0, 1fr);
    column-gap: 6px;
    row-gap: 4px;
  }
  .cell {
    display: block;
    inline-size: 100%;
    block-size: 16px;
    border-radius: 5px;
    background: color-mix(in srgb, var(--md-surface-container-highest) 72%, transparent);
  }
  .cell.l1 { background: color-mix(in srgb, var(--md-primary) 25%, transparent); }
  .cell.l2 { background: color-mix(in srgb, var(--md-primary) 48%, transparent); }
  .cell.l3 { background: color-mix(in srgb, var(--md-primary) 74%, transparent); }
  .cell.l4 { background: var(--md-primary); }
  .cell.future { background: color-mix(in srgb, var(--md-surface-container-highest) 28%, transparent); }
  .score-info summary, .day-details summary {
    min-block-size: var(--target-min);
    align-content: center;
    font: var(--type-label-m);
    color: var(--md-primary);
    cursor: pointer;
  }
  .score-info p { margin: 0 0 6px; font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .week-picker { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-block-end: 8px; }
  .wk-btn {
    min-inline-size: 64px;
    min-block-size: var(--target-min);
    padding-inline: 12px;
    border: 0;
    border-radius: 999px;
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
    font: var(--type-label-m);
    cursor: pointer;
  }
  .wk-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .wk-label { font: var(--type-label-m); color: var(--md-on-surface-variant); }
  .day-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
  .day-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-block-size: var(--target-min);
    padding: 6px 12px;
    border-radius: var(--radius-chip);
    background: var(--md-surface-container);
    font: var(--type-body-s);
  }
  .day-date { font-weight: 700; }
  .day-meta { color: var(--md-on-surface-variant); }
  .day-lvl { font: var(--type-label-s); padding: 2px 8px; border-radius: 999px; background: var(--md-surface-container-high); color: var(--md-on-surface-variant); }
  .day-lvl.l3, .day-lvl.l4 { background: var(--md-primary-container); color: var(--md-on-primary-container); }
</style>
