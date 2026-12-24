<script lang="ts">
  import { bidiIsolate } from '../../lib/domain/text/bidi';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';
  import Icon from '../../lib/ui/Icon.svelte';
  import SwipeRow from '../../lib/ui/SwipeRow.svelte';
  import type { StudyItem } from '../../lib/domain/model';
  import type { TodayOccurrence } from './today-selectors';

  let { row, busy, ontoggle, onedit }: {
    row: TodayOccurrence; busy: boolean; ontoggle: (row: TodayOccurrence) => void;
    onedit: (trigger: HTMLElement, item: StudyItem) => void;
  } = $props();
  let open = $state(false);
  const title = $derived(bidiIsolate(row.item.title));
  const label = $derived(row.done ? 'بازگرداندن به انجام‌نشده' : 'تکمیل وظیفه');

  function toggle() {
    open = false;
    ontoggle(row);
  }
</script>

<li data-today-row>
  <SwipeRow {open} onopen={() => { open = true; }} onclose={() => { open = false; }}>
    {#snippet actions()}
      <button class="row-action" type="button" disabled={busy} onclick={toggle}>{label}</button>
    {/snippet}
    <div class="task">
      <button type="button" class="shell-action completion" disabled={busy} aria-pressed={row.done}
        aria-label={`${label}: ${row.item.title}`} onclick={toggle}>
        <Icon name="check" size={20} />
      </button>
      <div class="task-copy">
        <p class={{ done: row.done }}>{title}</p>
        <small>{row.item.scheduledTime ? `${toPersianDigits(row.item.scheduledTime)} · ` : ''}{formatDuration(row.actualMinutes ?? row.item.estimatedMinutes)}</small>
      </div>
      <button type="button" class="shell-action" aria-label="ویرایش وظیفه" disabled={busy}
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
  small { color: var(--md-on-surface-variant); }
  .done { text-decoration: line-through; }
  .completion[aria-pressed='true'] {
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
  }
  .row-action {
    inline-size: 100%;
    min-block-size: var(--target-min);
    border: 0;
    background: transparent;
    font-size: 0.875rem;
  }
</style>
