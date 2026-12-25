<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import type { Subject } from '../../lib/domain/model';
  import { app } from '../../lib/state/app.svelte';
  import { planFrames, planModes, planView, type PlanMode } from '../../lib/state/plan-view.svelte';
  import type { PlanFrame } from '../../lib/domain/engine/universal-plan';
  import Icon from '../../lib/ui/Icon.svelte';

  let { subjects, subjectId, ondate }: {
    subjects: Subject[]; subjectId: string | null; ondate: (trigger: HTMLElement) => void;
  } = $props();

  const modes = { LIST: 'برنامه روزانه', CALENDAR: 'نمای ماه برنامه', KANBAN: 'صندوق و برد', REVIEW: 'جعبه مرور' };
  const frames = { TODAY: 'امروز', WEEK: 'این هفته', MONTH: 'این ماه', ALL: 'همه وظایف' };
  const availableModes = $derived(
    app.webPreferences.reviewBoxEnabled ? planModes : planModes.filter((m) => m !== 'REVIEW'),
  );
  $effect(() => {
    if (!app.webPreferences.reviewBoxEnabled && planView.mode === 'REVIEW') {
      planView.setMode('LIST');
    }
  });
</script>

<div class="toolbar" role="group" aria-label="نمایش برنامه">
  <label>نمای برنامه
    <select class="shell-action" value={planView.mode}
      onchange={(event) => planView.setMode(event.currentTarget.value as PlanMode)}>
      {#each availableModes as mode (mode)}<option value={mode}>{modes[mode]}</option>{/each}
    </select>
  </label>
  <label>بازه زمانی
    <select class="shell-action" value={planView.frame}
      onchange={(event) => planView.setFrame(event.currentTarget.value as PlanFrame)}>
      {#each planFrames as frame (frame)}<option value={frame}>{frames[frame]}</option>{/each}
    </select>
  </label>
  <label>فیلتر گروه
    <select class="shell-action" value={subjectId ?? ''}
      onchange={(event) => planView.setSubject(event.currentTarget.value || null)}>
      <option value="">همه گروه‌ها</option>
      {#each subjects as subject (subject.id)}<option value={subject.id}>{subject.name}</option>{/each}
    </select>
  </label>
  <button type="button" class="shell-action date" aria-label="تاریخ برنامه" onclick={(event) => ondate(event.currentTarget)}>
    <Icon name="calendar" size={20} /> {formatJalali(planView.selectedDate, 'long')}
  </button>
</div>

<style>
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: 8px;
    padding: 12px;
    border-radius: var(--radius-card);
    background: var(--md-surface-container-low);
  }
  label { flex: 1 1 6.5rem; min-inline-size: 0; display: grid; gap: 4px; font: var(--type-label-m); color: var(--md-on-surface-variant); }
  select { inline-size: 100%; font: var(--type-label-l); color: var(--md-on-surface); border-radius: var(--radius-chip); background: var(--md-surface-container); }
  .date {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    flex: 1 1 auto;
    border-radius: 999px;
    background: var(--md-surface-container-high);
    font: var(--type-label-l);
  }
</style>
