<script lang="ts">
  import type { ActivityHeatCell } from '../../lib/domain/engine/study-rhythm';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';

  let { weeks }: { weeks: ActivityHeatCell[][] } = $props();
  let active = $state<ActivityHeatCell | null>(null);

  const levelLabels = ['بدون فعالیت', 'کم (<۴۵)', 'متوسط (۴۵–۱۱۹)', 'خوب (۱۲۰–۲۰۹)', 'زیاد (۲۱۰+)'];
</script>

<section class="panel" aria-label="نقشه فعالیت">
  <h3>نقشه فعالیت (۸ هفته)</h3>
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
  .panel { display: grid; gap: var(--space-2); padding: var(--space-3); border-radius: var(--radius-card); background: var(--md-surface-container-low); }
  h3 { margin: 0; font-size: 0.95rem; }
  .heat-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 0.25rem; }
  .cell { min-block-size: 1.75rem; border: 1px solid transparent; border-radius: 0.35rem; background: var(--md-surface-container-highest); cursor: pointer; }
  .cell.l1 { background: color-mix(in srgb, var(--md-primary) 25%, var(--md-surface-container-highest)); }
  .cell.l2 { background: color-mix(in srgb, var(--md-primary) 50%, var(--md-surface-container-highest)); }
  .cell.l3 { background: color-mix(in srgb, var(--md-primary) 75%, var(--md-surface-container-highest)); }
  .cell.l4 { background: var(--md-primary); }
  .cell.future { opacity: 0.35; }
  .legend, .detail { margin: 0; font-size: 0.78rem; color: var(--md-on-surface-variant); }
  .detail { color: var(--md-on-surface); font-weight: 600; }
</style>
