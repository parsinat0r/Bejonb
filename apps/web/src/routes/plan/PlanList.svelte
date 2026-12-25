<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';
  import type { IsoDate } from '../../lib/domain/model';
  import type { PlanDayGroup } from '../../lib/state/plan-view.svelte';
  import PlanDayHeader from './PlanDayHeader.svelte';

  let { groups, inbox = [], row, onadd, oncap }: {
    groups: PlanDayGroup[]; inbox?: PlannedOccurrence[]; row: Snippet<[PlannedOccurrence]>;
    onadd: (trigger: HTMLElement, date: IsoDate) => void;
    oncap: (trigger: HTMLElement, group: PlanDayGroup) => void;
  } = $props();
</script>

{#each groups as group (group.date)}
  <section class="day" data-plan-day={group.date}>
    <PlanDayHeader snapshot={group.snapshot} onadd={(trigger) => onadd(trigger, group.date)}
      oncap={(trigger) => oncap(trigger, group)} />
    {#if group.rows.length}
      <ul>{#each group.rows as item (item.item.id + '|' + item.occurrenceKey)}{@render row(item)}{/each}</ul>
    {/if}
  </section>
{/each}
{#if inbox.length}
  <section class="day" aria-label="صندوق ورودی">
    <h3>صندوق ورودی</h3>
    <ul>{#each inbox as item (item.item.id)}{@render row(item)}{/each}</ul>
  </section>
{/if}

<style>
  .day { display: grid; gap: var(--space-2); padding-block: var(--space-3); border-block-end: 1px solid var(--md-outline-variant); }
  h3, ul { margin: 0; }
  ul { display: grid; gap: var(--space-2); padding: 0; }
</style>
