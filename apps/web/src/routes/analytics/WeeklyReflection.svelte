<script lang="ts">
  import type { WeeklyReflectionSummary } from '../../lib/domain/engine/weekly-insight';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';

  let { summary }: { summary: WeeklyReflectionSummary } = $props();
  const weekdays = ['دوشنبه‌ها', 'سه‌شنبه‌ها', 'چهارشنبه‌ها', 'پنجشنبه‌ها', 'جمعه‌ها', 'شنبه‌ها', 'یکشنبه‌ها'];
</script>

<section class="panel" aria-label="بازتاب هفتگی">
  <h3>بازتاب هفتگی</h3>
  <div class="stat-grid">
    <div class="stat-tile">
      <strong class="tabular-time">{toPersianDigits(summary.validSessionCount)}</strong>
      <span>جلسه معتبر</span>
    </div>
    <div class="stat-tile">
      <strong class="tabular-time">{toPersianDigits(summary.activeDaysCount)}</strong>
      <span>روز فعال</span>
    </div>
  </div>
  <p class="meta tabular-time">{formatDuration(summary.totalFocusMinutes)}</p>
  {#if summary.insights.length === 0}
    <p class="empty">برای الگوی دقیق‌تر هنوز داده کافی نیست (حداقل ۵ جلسه معتبر یا ۳ روز فعال).</p>
  {:else}
    <ul class="insights">
      {#each summary.insights as insight, i (i)}
        <li>
          {#if insight.kind === 'PeakFocusWindow'}
            اوج تمرکز تو بین ساعت {toPersianDigits(insight.startHour)} تا {toPersianDigits(insight.endHour)} بود ({toPersianDigits(insight.sessionCount)} جلسه).
          {:else if insight.kind === 'TypicalSessionLength'}
            مدت معمول جلسه‌های تو {formatDuration(insight.medianMinutes)} بود ({toPersianDigits(insight.sessionCount)} جلسه).
          {:else}
            پرفعالیت‌ترین روز هفته: {weekdays[insight.dayOfWeek - 1]} ({formatDuration(insight.totalMinutes)}).
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .panel { display: grid; gap: 10px; padding: 14px 16px; border-radius: var(--radius-card); border: 1px solid var(--md-outline-variant); background: var(--md-surface-container-low); }
  h3 { margin: 0; font: var(--type-title-s); }
  .stat-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .stat-tile { display: grid; gap: 2px; padding: 10px 12px; border-radius: var(--radius-control); background: var(--md-surface-container); }
  .stat-tile strong { font: var(--type-title-l); color: var(--md-primary); }
  .stat-tile span { font: var(--type-label-s); color: var(--md-on-surface-variant); }
  .meta, .empty { margin: 0; font: var(--type-body-s); color: var(--md-on-surface-variant); }
  .insights { margin: 0; padding-inline-start: 18px; display: grid; gap: 4px; font: var(--type-body-m); }
</style>
