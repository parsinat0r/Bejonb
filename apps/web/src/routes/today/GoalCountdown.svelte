<script lang="ts">
  import { app } from '../../lib/state/app.svelte';
  import { daysUntilGoal, primaryGoal } from '../../lib/domain/engine/goal-selectors';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import type { IsoDate } from '../../lib/domain/model';

  let { today, onopen }: { today: IsoDate; onopen: (trigger: HTMLElement) => void } = $props();
  const goal = $derived(app.repository ? primaryGoal(app.repository) : null);
  const days = $derived(goal ? daysUntilGoal(goal, today) : 0);
</script>

<section aria-label="شمارش معکوس">
  {#if goal}
    <div class="countdown">
      <h3 title={goal.title}>{goal.title}</h3>
      <span>{days === 0 ? 'امروز' : days > 0 ? `${toPersianDigits(days)} روز مانده` : `${toPersianDigits(-days)} روز گذشته`}</span>
      <time datetime={goal.targetDate}>{formatJalali(goal.targetDate, 'long')}</time>
    </div>
  {/if}
  <button class="shell-action" type="button" onclick={(event) => onopen(event.currentTarget)}>مدیریت هدف‌ها</button>
</section>

<style>
  section { min-inline-size:0; }
  .countdown {
    min-inline-size:0; margin-block-end:var(--space-2); padding:var(--space-3);
    background:var(--md-secondary-container); color:var(--md-on-secondary-container);
    border-radius:var(--radius-card);
  }
  h3 { margin:0; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; }
  time { display:block; }
</style>
