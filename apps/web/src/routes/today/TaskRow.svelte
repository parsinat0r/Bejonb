<script lang="ts">
  import { app } from '../../lib/state/app.svelte';
  import { subjectFor } from '../../lib/domain/engine/goal-selectors';
  import { subjectColors, subjectIcons } from '../../lib/theme/subject-tokens';
  import { bidiIsolate } from '../../lib/domain/text/bidi';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';
  import Icon from '../../lib/ui/Icon.svelte';
  import SwipeRow from '../../lib/ui/SwipeRow.svelte';
  import type { StudyItem } from '../../lib/domain/model';
  import type { TodayOccurrence } from './today-selectors';

  let { row, busy, dateLabel, ontoggle, onedit, onrowaction }: {
    row: TodayOccurrence; busy: boolean; dateLabel?: string; ontoggle: (row: TodayOccurrence) => void;
    onrowaction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement) => void;
    onedit: (trigger: HTMLElement, item: StudyItem) => void;
  } = $props();
  let open = $state(false);
  let editTrigger: HTMLButtonElement;
  const group = $derived(subjectFor(app.subjects, row.item.subjectId));
  const color = $derived(subjectColors[(group?.colorTokenIndex ?? 0) % subjectColors.length]?.[1] ?? '--md-primary');
  const icon = $derived(subjectIcons.find(([key]) => key === group?.iconKey)?.[2] ?? 'book');
  const title = $derived(bidiIsolate(row.item.title));
  const label = $derived(row.done ? 'بازگرداندن به انجام‌نشده' : 'تکمیل وظیفه');

  function toggle() {
    if (busy) return;
    open = false;
    ontoggle(row);
  }
  function rowAction(kind: 'delete' | 'snooze') {
    if (busy) return;
    open = false;
    onrowaction(kind, row, editTrigger);
  }
</script>

<li data-today-row>
  <SwipeRow {open} actionWidth={144} oncommit={(direction) => direction === 'right' ? toggle() : rowAction('snooze')}
    onopen={() => { open = true; }} onclose={() => { open = false; }}>
    {#snippet actions()}
      <div class="row-actions">
        <button class="row-action" type="button" aria-label={label} disabled={busy} onclick={toggle}><Icon name="check" size={20} /></button>
        <button class="row-action" type="button" aria-label="انتقال به روز بعد" disabled={busy} onclick={() => rowAction('snooze')}><Icon name="calendar" size={20} /></button>
        <button class="row-action" type="button" aria-label="حذف وظیفه" disabled={busy} onclick={() => rowAction('delete')}><Icon name="trash" size={20} /></button>
      </div>
    {/snippet}
    <div class="task">
      <button type="button" class="shell-action completion" disabled={busy} aria-pressed={row.done}
        aria-label={`${label}: ${row.item.title}`} onclick={toggle}>
        <Icon name="check" size={20} />
      </button>
      <div class="task-copy">
        <p class={{ done: row.done }}>{title}</p>
        {#if row.item.subjectId}<small class="group" style:--group-color={`var(${color})`}>
          <Icon name={icon} size={16} /> {group?.name ?? 'عمومی'}
        </small>{/if}
        <small>{dateLabel ? dateLabel + ' · ' : ''}{row.item.scheduledTime ? `${toPersianDigits(row.item.scheduledTime)} · ` : ''}{formatDuration(row.actualMinutes ?? row.item.estimatedMinutes)}</small>
      </div>
      <button type="button" class="shell-action" aria-label="ویرایش وظیفه" disabled={busy} bind:this={editTrigger}
        onclick={(event) => onedit(event.currentTarget, row.item)}><Icon name="edit" size={20} /></button>
    </div>
  </SwipeRow>
</li>

<style>
  li { list-style: none; }
  .task {
    display: flex;
    flex: 1;
    min-inline-size: 0;
    align-items: center;
    gap: var(--space-2);
    padding-inline-start: var(--space-2);
    padding-block: var(--space-2);
  }
  .task-copy { flex: 1; min-inline-size: 0; }
  p { margin: 0; overflow-wrap: anywhere; }
  .group { display:block; overflow-wrap:anywhere; }
  .group :global(svg) { color:var(--group-color); }
  small { color: var(--md-on-surface-variant); }
  .done { text-decoration: line-through; }
  .completion[aria-pressed='true'] {
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
  }
  .row-actions { display: flex; }
  .row-action {
    inline-size: var(--target-min);
    min-block-size: var(--target-min);
    border: 0;
    background: transparent;
    display: grid;
    place-items: center;
  }
</style>
