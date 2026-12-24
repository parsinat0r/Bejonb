<script lang="ts">
  import type { IsoDate, TaskPriority } from '../../lib/domain/model';
  import type { DraftField, DraftOverride, TaskDraft } from '../../lib/domain/task-draft';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import DurationSlider from './DurationSlider.svelte';
  import JalaliDialog from './JalaliDialog.svelte';
  import RecurrenceEditor from './RecurrenceEditor.svelte';
  import TimeDial from './TimeDial.svelte';

  let { field, open, draft, today, returnFocus, onpick, onclose }: {
    field: DraftField;
    open: boolean;
    draft: TaskDraft;
    today: IsoDate;
    returnFocus?: HTMLElement;
    onpick: (change: DraftOverride) => void;
    onclose: () => void;
  } = $props();

  const titles = {
    date: 'انتخاب تاریخ', time: 'انتخاب ساعت', duration: 'مدت زمان تخمینی',
    priority: 'اولویت', recurrence: 'تکرار',
  };
  const priorities: ReadonlyArray<[TaskPriority, string]> = [
    ['P1', 'فوری'], ['P2', 'بالا'], ['P3', 'متوسط'], ['P4', 'عادی'],
  ];
</script>

<Sheet {open} {returnFocus} title={titles[field]} {onclose}>
  {#if open}
    {#if field === 'date'}
      <JalaliDialog {today} value={draft.scheduledDate} onpick={(value) => onpick({ field: 'date', value })} />
    {:else if field === 'time'}
      <TimeDial value={draft.scheduledTime} onpick={(value) => onpick({ field: 'time', value })} />
    {:else if field === 'duration'}
      <DurationSlider value={draft.estimatedMinutes} onpick={(value) => onpick({ field: 'duration', value })} />
    {:else if field === 'priority'}
      <div class="picker-actions">
        {#each priorities as [priority, label] (priority)}
          <button type="button" class="shell-action" aria-pressed={draft.priority === priority}
            onclick={() => onpick({ field: 'priority', value: priority })}>{label}</button>
        {/each}
      </div>
    {:else}
      <RecurrenceEditor rule={draft.recurrence} onpick={(value) => onpick({ field: 'recurrence', value })} />
    {/if}
  {/if}
</Sheet>

<style>
  :global(.task-picker), :global(.task-picker label) { display: grid; gap: var(--space-2); }
  :global(.task-picker input:not([type='range'])) {
    inline-size: 100%;
    min-block-size: var(--target-min);
    padding-inline: var(--space-3);
    border: 1px solid var(--md-outline);
    border-radius: var(--radius-control);
    background: var(--md-surface);
  }
  :global(.task-picker .invalid) { margin: 0; color: var(--md-error); }
  :global(.picker-actions) { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  :global(.task-picker .confirm) {
    background: var(--md-primary);
    color: var(--md-on-primary);
  }
  :global(.picker-actions button[aria-pressed='true']) {
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
  }
</style>
