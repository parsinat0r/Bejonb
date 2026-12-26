<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';
  import type { IsoDate } from '../../lib/domain/model';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { planView, type PlanDayGroup } from '../../lib/state/plan-view.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import PlanDayHeader from './PlanDayHeader.svelte';

  let { groups, inbox = [], row, onadd, oncap }: {
    groups: PlanDayGroup[]; inbox?: PlannedOccurrence[]; row: Snippet<[PlannedOccurrence]>;
    onadd: (trigger: HTMLElement, date: IsoDate) => void;
    oncap: (trigger: HTMLElement, group: PlanDayGroup) => void;
  } = $props();
</script>

{#each groups as group (group.date)}
  {#if group.rows.length || group.date === planView.selectedDate}
    <section class="day" data-plan-day={group.date}>
      <PlanDayHeader snapshot={group.snapshot} onadd={(trigger) => onadd(trigger, group.date)}
        oncap={(trigger) => oncap(trigger, group)} />
      {#if group.rows.length}
        <ul>{#each group.rows as item (item.item.id + '|' + item.occurrenceKey)}{@render row(item)}{/each}</ul>
      {/if}
    </section>
  {:else}
    <div class="empty-day-row" data-plan-day={group.date}>
      <span>{formatJalali(group.date, 'short')}</span>
      <button type="button" class="quick-add-day" aria-label={`افزودن وظیفه به ${formatJalali(group.date, 'long')}`} onclick={(e) => onadd(e.currentTarget, group.date)}>
        <Icon name="plus" size={16} />
        <span>افزودن</span>
      </button>
    </div>
  {/if}
{/each}
{#if inbox.length}
  <section class="day" aria-label="صندوق ورودی">
    <h3>صندوق ورودی</h3>
    <ul>{#each inbox as item (item.item.id)}{@render row(item)}{/each}</ul>
  </section>
{/if}

<style>
  .day { display: grid; gap: var(--space-2); padding-block: var(--space-3); border-block-end: 1px solid var(--md-outline-variant); }
  .empty-day-row { display: flex; align-items: center; justify-content: space-between; min-block-size: 48px; padding-inline: 4px; border-block-end: 1px solid color-mix(in srgb, var(--md-outline-variant) 50%, transparent); font: var(--type-label-l); color: var(--md-on-surface-variant); }
  .quick-add-day { display: inline-flex; align-items: center; gap: 4px; min-block-size: var(--target-min); padding-inline: 12px; border: 0; border-radius: 999px; background: var(--md-surface-container); color: var(--md-primary); font: var(--type-label-m); cursor: pointer; }
  h3, ul { margin: 0; }
  ul { display: grid; gap: var(--space-2); padding: 0; }
</style>
