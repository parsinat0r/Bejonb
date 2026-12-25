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
  .toolbar { display: flex; flex-wrap: wrap; align-items: end; gap: var(--space-3); }
  label { flex: 1 1 6rem; min-inline-size: 0; display: grid; gap: var(--space-1); }
  select { inline-size: 100%; font: inherit; }
  .date { display: flex; align-items: center; justify-content: center; gap: var(--space-2); flex: 1 1 auto; }
</style>
