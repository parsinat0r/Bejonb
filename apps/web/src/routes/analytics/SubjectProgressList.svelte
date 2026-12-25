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
        <li>
          <strong>{row.title}</strong>
          <span>
            {formatDuration(row.completedMinutes)}
            {#if row.plannedMinutes > 0}
              از {formatDuration(row.plannedMinutes)} ({toPersianDigits(row.completedCount)} / {toPersianDigits(row.totalCount)})
            {:else}
              · برنامه‌ای نیست
            {/if}
          </span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .panel { display: grid; gap: var(--space-2); padding: var(--space-3); border-radius: var(--radius-card); background: var(--md-surface-container-low); }
  h3 { margin: 0; font-size: 0.95rem; }
  .empty { margin: 0; font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .rows { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-2); }
  .rows li { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--space-2); font-size: 0.88rem; }
  .rows span { color: var(--md-on-surface-variant); }
</style>
