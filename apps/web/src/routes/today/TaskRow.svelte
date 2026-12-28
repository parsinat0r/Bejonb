<script lang="ts">
  import { app } from '../../lib/state/app.svelte';
  import { subjectFor } from '../../lib/domain/engine/goal-selectors';
  import { subjectIcons, subjectColors } from '../../lib/theme/subject-tokens';
  import { isRecurring } from '../../lib/domain/engine/recurrence';
  import { bidiIsolate } from '../../lib/domain/text/bidi';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';
  import Icon from '../../lib/ui/Icon.svelte';
  import TaskSwipe from './TaskSwipe.svelte';
  import type { StudyItem } from '../../lib/domain/model';
  import type { TodayOccurrence } from './today-selectors';

  let { row, busy, dateLabel, ontoggle, onedit, onrowaction, onplay, onlongpress, selected }: {
    row: TodayOccurrence; busy: boolean; dateLabel?: string; ontoggle: (row: TodayOccurrence) => void;
    onrowaction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement) => void;
    onedit: (trigger: HTMLElement, item: StudyItem) => void;
    onplay?: (item: StudyItem, trigger: HTMLElement) => void;
    onlongpress?: () => void;
    selected?: boolean;
  } = $props();
  let detailsOpen = $state(false);
  let detailsMod = $state<Promise<typeof import('./TaskDetails.svelte')>>();
  let detailsTrigger = $state<HTMLElement | null>(null);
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

  function openDetails(trigger?: HTMLElement) {
    if (busy || selected !== undefined) return;
    detailsTrigger = trigger ?? editTrigger;
    detailsMod ??= import('./TaskDetails.svelte');
    detailsOpen = true;
  }

  function select() {
    if (busy) return;
    detailsOpen = false;
    onlongpress?.();
  }

  function toggle() {
    if (busy) return;
    detailsOpen = false;
    ontoggle(row);
  }
  function rowAction(kind: 'delete' | 'snooze', trigger?: HTMLElement) {
    if (busy) return;
    detailsOpen = false;
    onrowaction(kind, row, trigger ?? editTrigger);
  }
</script>

<li data-today-row data-tour={!row.done ? 'task' : undefined} class={{ selected, done: row.done }} style:--rail-color={railColor}>
  <TaskSwipe enabled={!row.done && selected === undefined}
    onlongpress={onlongpress ? select : undefined}
    oncommit={!row.done && selected === undefined ? (direction) => direction === 'right' ? toggle() : openDetails() : undefined}>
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
      <button type="button" class="task-copy" data-row-drag disabled={busy || selected !== undefined}
        onclick={(e) => openDetails(e.currentTarget)}>
        <span class="action-label">جزئیات و ویرایش</span>
        <span class={{ 'task-title': true, 'is-done': row.done }}>{title}</span>
        <small class="meta">
          {#if row.item.subjectId}<span class="group" style:--group-color={`var(${color})`}>
            <Icon name={icon} size={14} /> <bdi>{group?.name ?? 'عمومی'}</bdi>
          </span>{/if}
          {#if row.item.priority !== 'P4'}<span class="prio"><Icon name="flag" size={13} />{row.item.priority}</span>{/if}
          {#if repeating}<span class="rep"><Icon name="repeat" size={13} />تکراری</span>{/if}
          <span>{dateLabel ? dateLabel + ' · ' : ''}{row.item.scheduledTime ? `${toPersianDigits(row.item.scheduledTime)} · ` : ''}{durationLabel}</span>
        </small>
      </button>
      {#if onplay && !row.done && selected === undefined}
        <button type="button" class="icon-btn row-play" data-tour="play" disabled={busy}
          aria-label={`شروع تمرکز برای ${row.item.title}، ${toPersianDigits(Math.max(1, row.item.estimatedMinutes))} دقیقه`}
          onclick={(e) => onplay(row.item, e.currentTarget)}><Icon name="play" size={22} /></button>
      {/if}
      <button type="button" class="icon-btn edit-btn" aria-label={`کنش‌های ${row.item.title}`} disabled={busy || selected !== undefined} bind:this={editTrigger}
        onclick={(event) => openDetails(event.currentTarget)}><Icon name="more" size={20} /></button>
    </div>
  </TaskSwipe>
</li>

{#if detailsMod}
  {#await detailsMod then { default: TaskDetails }}
    <TaskDetails open={detailsOpen} {row} groupName={group?.name ?? 'عمومی'} {busy} returnFocus={detailsTrigger}
      {onedit} ontoggle={toggle} onmove={(t) => rowAction('snooze', t)} ondelete={(t) => rowAction('delete', t)}
      onselect={onlongpress ? select : undefined} onclose={() => { detailsOpen = false; }} />
  {/await}
{/if}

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
    gap: 6px;
    padding-inline: 10px 4px;
    padding-block: 6px;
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
  .task-copy {
    flex: 1;
    min-inline-size: 0;
    min-block-size: 48px;
    display: grid;
    gap: 2px;
    align-content: center;
    border: 0;
    background: transparent;
    color: inherit;
    padding: 0;
    text-align: start;
    cursor: pointer;
  }
  .task-title { margin: 0; font: var(--type-title-m); overflow-wrap: anywhere; }
  .action-label { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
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
  .icon-btn:focus-visible, .task-copy:focus-visible { outline: 2px solid var(--md-primary); outline-offset: -2px; }
  .completion[aria-pressed='true'] { color: var(--md-primary); }
  .row-play { color: var(--md-primary); }
  .edit-btn { opacity: 0.75; }
</style>
