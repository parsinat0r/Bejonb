<script lang="ts">
  import type { SubjectProgress } from '../../lib/domain/engine/analytics';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';

  let { rows }: { rows: SubjectProgress[] } = $props();
</script>

<section class="panel" aria-label="زمان وظایف انجام‌شده">
  <h3>زمان وظایف انجام‌شده</h3>
  {#if rows.length === 0}
    <p class="empty">هنوز وظیفه‌ای برای مقایسه گروه‌ها ثبت نشده است.</p>
  {:else}
    <ul class="rows">
      {#each rows as row (row.subjectId ?? 'general')}
        <li class="row">
          <div class="row-top">
            <strong>{row.title}</strong>
            <span class="tabular-time">
              {formatDuration(row.completedMinutes)}
              {#if row.plannedMinutes > 0}
                از {formatDuration(row.plannedMinutes)} ({toPersianDigits(row.completedCount)} / {toPersianDigits(row.totalCount)})
              {:else}
                · برنامه‌ای نیست
              {/if}
            </span>
          </div>
          {#if row.plannedMinutes > 0}
            <div class="meter" aria-hidden="true">
              <span class="meter-fill" style:--ratio={Math.min(1, row.completedMinutes / row.plannedMinutes)}></span>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .panel { display: grid; gap: 8px; }
  h3 { margin: 0; font: var(--type-title-s); }
  .empty { margin: 0; padding: 16px; border-radius: var(--radius-card); background: var(--md-surface-container-low); font: var(--type-body-s); color: var(--md-on-surface-variant); }
  .rows { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--radius-join-gap); }
  .row { display: grid; gap: 8px; padding: 14px 16px; border-radius: var(--radius-join-inner); background: var(--md-surface-container-low); }
  .row:first-child { border-start-start-radius: var(--radius-card); border-start-end-radius: var(--radius-card); }
  .row:last-child { border-end-start-radius: var(--radius-card); border-end-end-radius: var(--radius-card); }
  .row-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; font: var(--type-body-m); }
  .row-top span { font: var(--type-label-m); color: var(--md-on-surface-variant); }
  .meter { inline-size: 100%; block-size: 5px; border-radius: 999px; background: var(--md-surface-container-highest); overflow: hidden; }
  .meter-fill { display: block; block-size: 100%; inline-size: calc(var(--ratio, 0) * 100%); border-radius: inherit; background: var(--md-primary); }
</style>
