<script lang="ts">
  import { app } from '../../lib/state/app.svelte';
  import { subjectFor } from '../../lib/domain/engine/goal-selectors';
  import { subjectIcons, subjectColors } from '../../lib/theme/subject-tokens';
  import { isRecurring } from '../../lib/domain/engine/recurrence';
  import { bidiIsolate } from '../../lib/domain/text/bidi';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';
  import Icon from '../../lib/ui/Icon.svelte';
  import SwipeRow from '../../lib/ui/SwipeRow.svelte';
  import type { StudyItem } from '../../lib/domain/model';
  import type { TodayOccurrence } from './today-selectors';

  let { row, busy, dateLabel, ontoggle, onedit, onrowaction, onlongpress, selected }: {
    row: TodayOccurrence; busy: boolean; dateLabel?: string; ontoggle: (row: TodayOccurrence) => void;
    onrowaction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement) => void;
    onedit: (trigger: HTMLElement, item: StudyItem) => void;
    onlongpress?: () => void;
    selected?: boolean;
  } = $props();
  let open = $state(false);
  let editTrigger: HTMLButtonElement;
  const group = $derived(subjectFor(app.subjects, row.item.subjectId));
  const color = $derived(subjectColors[(group?.colorTokenIndex ?? 0) % subjectColors.length]?.[1] ?? '--md-primary');
  const icon = $derived(subjectIcons.find(([key]) => key === group?.iconKey)?.[2] ?? 'book');
  const title = $derived(bidiIsolate(row.item.title));
  const label = $derived(row.done ? 'بازگرداندن به انجام‌نشده' : 'تکمیل وظیفه');
  const repeating = $derived(isRecurring(row.item));
  const railColor = $derived(
    row.item.priority === 'P1'
      ? 'var(--md-error)'
      : row.item.priority === 'P2'
        ? 'var(--md-tertiary)'
        : row.item.priority === 'P3'
          ? 'var(--md-primary)'
          : `color-mix(in srgb, var(${color}) 45%, transparent)`,
  );
  const durationLabel = $derived(
    row.actualMinutes != null && row.actualMinutes > 0
      ? `ثبت‌شده ${formatDuration(row.actualMinutes)} / ${formatDuration(row.item.estimatedMinutes)}`
      : formatDuration(row.item.estimatedMinutes),
  );

  function select() {
    if (busy) return;
    open = false;
    onlongpress?.();
  }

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

{#snippet actions()}
  <div class="row-actions">
    <button class="row-action" type="button" aria-label={label} disabled={busy} onclick={toggle}><Icon name="check" size={20} /></button>
    <button class="row-action" type="button" aria-label="انتقال به روز بعد" disabled={busy} onclick={() => rowAction('snooze')}><Icon name="calendar" size={20} /></button>
    <button class="row-action" type="button" aria-label="حذف وظیفه" disabled={busy} onclick={() => rowAction('delete')}><Icon name="trash" size={20} /></button>
    {#if onlongpress}
      <button class="row-action" type="button" aria-label={`انتخاب وظیفه: ${row.item.title}`} disabled={busy} onclick={select}><Icon name="plus" size={20} /></button>
    {/if}
  </div>
{/snippet}

<li data-today-row class={{ selected, done: row.done }} style:--rail-color={railColor}>
  <SwipeRow open={selected === undefined && open} actionWidth={onlongpress ? 192 : 144}
    actions={selected === undefined ? actions : undefined}
    onlongpress={onlongpress ? select : undefined}
    oncommit={selected === undefined ? (direction) => direction === 'right' ? toggle() : rowAction('snooze') : undefined}
    onopen={() => { open = true; }} onclose={() => { open = false; }}>
    <div class="task">
      <span class="rail" aria-hidden="true"></span>
      {#if selected !== undefined}
        <button type="button" class="icon-btn completion" disabled={busy} aria-pressed={selected}
          aria-label={`انتخاب وظیفه: ${row.item.title}`} onclick={select}><Icon name={selected ? 'check' : 'plus'} size={20} /></button>
      {:else}
        <button type="button" class="icon-btn completion" disabled={busy} aria-pressed={row.done}
          aria-label={`${label}: ${row.item.title}`} onclick={toggle}>
          {#if row.done}<Icon name="check-circle" size={22} />{:else}<Icon name="radio-unchecked" size={22} />{/if}
        </button>
      {/if}
      <div class="task-copy">
        <p class={{ 'task-title': true, 'is-done': row.done }}>{title}</p>
        <small class="meta">
          {#if row.item.subjectId}<span class="group" style:--group-color={`var(${color})`}>
            <Icon name={icon} size={14} /> <bdi>{group?.name ?? 'عمومی'}</bdi>
          </span>{/if}
          {#if row.item.priority !== 'P4'}<span class="prio"><Icon name="flag" size={13} />{row.item.priority}</span>{/if}
          {#if repeating}<span class="rep"><Icon name="repeat" size={13} />تکراری</span>{/if}
          <span>{dateLabel ? dateLabel + ' · ' : ''}{row.item.scheduledTime ? `${toPersianDigits(row.item.scheduledTime)} · ` : ''}{durationLabel}</span>
        </small>
      </div>
      <button type="button" class="icon-btn edit-btn" aria-label={`ویرایش وظیفه: ${row.item.title}`} disabled={busy || selected !== undefined} bind:this={editTrigger}
        onclick={(event) => onedit(event.currentTarget, row.item)}><Icon name="edit" size={18} /></button>
    </div>
  </SwipeRow>
</li>

<style>
  li {
    list-style: none;
    overflow: hidden;
    border-radius: var(--radius-join-inner);
    background: var(--md-surface-container);
  }
  li:first-child {
    border-start-start-radius: var(--radius-join-outer);
    border-start-end-radius: var(--radius-join-outer);
  }
  li:last-child {
    border-end-start-radius: var(--radius-join-outer);
    border-end-end-radius: var(--radius-join-outer);
  }
  li.done { background: var(--md-surface-container-low); }
  li.selected { background: var(--md-secondary-container); color: var(--md-on-secondary-container); }
  .task {
    position: relative;
    display: flex;
    flex: 1;
    min-inline-size: 0;
    align-items: center;
    gap: 8px;
    padding-inline: 10px 4px;
    padding-block: 8px;
  }
  .rail {
    position: absolute;
    inset-inline-start: 0;
    inset-block: 10px;
    inline-size: 3.5px;
    border-radius: 999px;
    background: var(--rail-color);
  }
  li.done .rail { opacity: 0.38; }
  .task-copy { flex: 1; min-inline-size: 0; display: grid; gap: 2px; }
  .task-title { margin: 0; font: var(--type-title-m); overflow-wrap: anywhere; }
  .is-done { text-decoration: line-through; opacity: 0.7; }
  .group { display: inline-flex; align-items: center; gap: 3px; }
  .group :global(svg) { color: var(--group-color); }
  small { color: var(--md-on-surface-variant); font: var(--type-body-s); }
  .meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .prio { display: inline-flex; align-items: center; gap: 2px; font-weight: 600; color: var(--md-error); }
  .rep { display: inline-flex; align-items: center; gap: 2px; }
  .icon-btn {
    display: grid;
    place-items: center;
    flex: none;
    min-inline-size: 48px;
    min-block-size: 48px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--md-on-surface-variant);
    cursor: pointer;
  }
  .icon-btn:focus-visible { outline: 2px solid var(--md-primary); outline-offset: -2px; }
  .completion[aria-pressed='true'] { color: var(--md-primary); }
  .edit-btn { opacity: 0.75; }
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
