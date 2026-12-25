<script lang="ts">
  import type { WeeklyReflectionSummary } from '../../lib/domain/engine/weekly-insight';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';

  let { summary }: { summary: WeeklyReflectionSummary } = $props();
  const weekdays = ['دوشنبه‌ها', 'سه‌شنبه‌ها', 'چهارشنبه‌ها', 'پنجشنبه‌ها', 'جمعه‌ها', 'شنبه‌ها', 'یکشنبه‌ها'];
</script>

<section class="panel" aria-label="بازتاب هفتگی">
  <h3>بازتاب هفتگی</h3>
  <p class="meta">
    {formatDuration(summary.totalFocusMinutes)} · {toPersianDigits(summary.validSessionCount)} جلسه معتبر · {toPersianDigits(summary.activeDaysCount)} روز فعال
  </p>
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
  .panel { display: grid; gap: var(--space-2); padding: var(--space-3); border-radius: var(--radius-card); background: var(--md-surface-container-low); }
  h3 { margin: 0; font-size: 0.95rem; }
  .meta, .empty { margin: 0; font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .insights { margin: 0; padding-inline-start: var(--space-4); display: grid; gap: var(--space-1); font-size: 0.9rem; }
</style>
