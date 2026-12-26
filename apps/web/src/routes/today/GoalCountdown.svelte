<script lang="ts">
  import { app } from '../../lib/state/app.svelte';
  import { daysUntilGoal, primaryGoal } from '../../lib/domain/engine/goal-selectors';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import type { IsoDate } from '../../lib/domain/model';

  let { today, ongoals }: { today: IsoDate; ongoals?: (trigger: HTMLElement) => void } = $props();
  const goal = $derived(app.repository ? primaryGoal(app.repository) : null);
  const days = $derived(goal ? daysUntilGoal(goal, today) : 0);
  const summary = $derived(
    !goal ? ''
      : days === 0 ? `${goal.title} · امروز`
      : days > 0 ? `تا ${goal.title}، ${toPersianDigits(days)} روز مونده`
      : `${toPersianDigits(-days)} روز از ${goal.title} گذشته`,
  );
</script>

{#if goal}
  <section aria-label="شمارش معکوس">
    <div class="countdown">
      <div class="goal-copy">
        <h3 title={goal.title}>{summary}</h3>
        <time datetime={goal.targetDate}>{formatJalali(goal.targetDate, 'long')}</time>
      </div>
      {#if ongoals}
        <button type="button" class="edit-goals" onclick={(e) => ongoals(e.currentTarget)}>ویرایش هدف‌ها</button>
      {/if}
    </div>
  </section>
{/if}

<style>
  section { min-inline-size: 0; }
  .countdown {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-inline-size: 0;
    margin-block-end: var(--space-2);
    padding: 12px 14px;
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
    border-radius: var(--radius-card);
  }
  .goal-copy { flex: 1 1 140px; min-inline-size: 0; display: grid; gap: 2px; }
  h3 { margin: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font: var(--type-title-s); }
  time { display: block; font: var(--type-label-m); opacity: 0.85; }
  .edit-goals {
    min-block-size: var(--target-min);
    padding-inline: 12px;
    border: 0;
    border-radius: 999px;
    background: color-mix(in srgb, var(--md-surface) 45%, transparent);
    color: inherit;
    font: var(--type-label-m);
    font-weight: 600;
    cursor: pointer;
  }
</style>
