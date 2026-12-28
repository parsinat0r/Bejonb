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
      {#if !draft.recurrence}
        <button type="button" class="shell-action" onclick={() => onpick({ field: 'date', value: null })}>بدون تاریخ</button>
      {/if}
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
      <RecurrenceEditor rule={draft.recurrence} startDate={draft.scheduledDate} onpick={(value) => onpick({ field: 'recurrence', value })} />
    {/if}
  {/if}
</Sheet>
