<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { IsoDate, StudyItem } from '../../lib/domain/model';
  import TaskRow from './TaskRow.svelte';
  import TodayEmpty from './TodayEmpty.svelte';
  import type { TodayOccurrence } from './today-selectors';

  let { pending, completed, shield, hasItems, filteredEmpty = false, zeroEssentials = false, otherDays, busy, ontoggle, onedit, onrowaction, onplay, onadd, onselect, onclearFilter, onshowAll }: {
    pending: TodayOccurrence[]; completed: TodayOccurrence[]; shield: boolean;
    hasItems: boolean; filteredEmpty?: boolean; zeroEssentials?: boolean; otherDays: IsoDate[]; busy: boolean;
    onedit: (trigger: HTMLElement, item: StudyItem) => void;
    onrowaction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement) => void;
    onplay?: (item: StudyItem, trigger: HTMLElement) => void;
    ontoggle: (row: TodayOccurrence) => void; onadd: (trigger: HTMLElement) => void; onselect: (day: IsoDate) => void;
    onclearFilter?: () => void; onshowAll?: () => void;
  } = $props();
</script>

<section class="agenda" aria-label="وظایف">
  {#if pending.length}
    <ul>
      {#each pending as row (row.key)}
        <TaskRow {row} {busy} {ontoggle} {onedit} {onrowaction} {onplay} />
      {/each}
    </ul>
  {:else}
    <TodayEmpty {hasItems} {shield} {filteredEmpty} {zeroEssentials} {onadd} {onclearFilter} {onshowAll} />
  {/if}

  {#if completed.length}
    <details>
      <summary>تکمیل‌شده‌ها ({toPersianDigits(completed.length)})</summary>
      <ul>
        {#each completed as row (row.key)}
          <TaskRow {row} {busy} {ontoggle} {onedit} {onrowaction} />
        {/each}
      </ul>
    </details>
  {/if}

  {#if !hasItems && otherDays.length}
    <section aria-label="وظایف هفته" class="week-agenda">
      {#each otherDays as day (day)}
        <button type="button" class="shell-action" onclick={() => onselect(day)}>{formatJalali(day, 'short')}</button>
      {/each}
    </section>
  {/if}
</section>

<style>
  .agenda { display: grid; gap: 12px; }
  ul { display: grid; gap: 2px; margin: 0; padding: 0; }
  summary {
    display: flex;
    align-items: center;
    min-block-size: var(--target-min);
    padding-inline: 4px;
    font: var(--type-title-s);
    color: var(--md-on-surface-variant);
    cursor: pointer;
  }
  .week-agenda { display: flex; flex-wrap: wrap; gap: var(--space-2); }
</style>
