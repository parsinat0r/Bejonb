<script lang="ts">
  import { onMount } from 'svelte';
  import { app } from '../../lib/state/app.svelte';
  import { createPlanQuery, planView, type PlanDayGroup } from '../../lib/state/plan-view.svelte';
  import { pushUndo } from '../../lib/state/undo.svelte';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { formatDuration } from '../../lib/domain/text/duration';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';
  import type { IsoDate, StudyItem } from '../../lib/domain/model';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import JalaliDialog from '../today/JalaliDialog.svelte';
  import TaskRow from '../today/TaskRow.svelte';
  import type { TodayOccurrence } from '../today/today-selectors';
  import Burnup from './Burnup.svelte';
  import PlanBoard from './PlanBoard.svelte';
  import PlanCalendar from './PlanCalendar.svelte';
  import PlanList from './PlanList.svelte';
  import PlanToolbar from './PlanToolbar.svelte';

  let { busy, openEditor, toggle, rowAction }: {
    busy: boolean;
    openEditor: (trigger: HTMLElement, item: StudyItem | null, date: IsoDate) => void;
    toggle: (row: TodayOccurrence, date: IsoDate) => void;
    rowAction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement, date: IsoDate) => void;
  } = $props();

  const query = createPlanQuery();
  let dateOpen = $state(false);
  let dateTrigger = $state<HTMLElement>();
  let capOpen = $state(false);
  let capTrigger = $state<HTMLElement>();
  let capDate = $state<IsoDate>('');
  let capMinutes = $state(0);
  let capMax = $state(1440);
  let saving = $state(false);
  let capError = $state(false);

  onMount(() => {
    planView.refreshToday();
    const refresh = () => { if (!document.hidden) planView.refreshToday(); };
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.clearInterval(timer);
    };
  });

  function showCap(trigger: HTMLElement, group: PlanDayGroup) {
    capTrigger = trigger;
    capDate = group.date;
    capMinutes = group.snapshot.capMinutes;
    capMax = Math.max(1440, capMinutes);
    capError = false;
    capOpen = true;
  }

  async function saveCap() {
    const repo = app.repository;
    if (!repo || busy || saving) return;
    const date = capDate;
    const previous = app.dayOverrides[date]?.customCapMinutes ?? null;
    saving = true;
    capError = false;
    try {
      await repo.updateDayCap(date, capMinutes);
      pushUndo('ظرفیت روز ذخیره شد', () => repo.updateDayCap(date, previous));
      capOpen = false;
    } catch {
      capError = true;
    } finally {
      saving = false;
    }
  }

  function add(trigger: HTMLElement, date: IsoDate) {
    openEditor(trigger, null, date);
  }

  function taskRow(item: PlannedOccurrence): TodayOccurrence {
    const key = item.item.id + '|' + item.occurrenceKey;
    const entry = app.completions[key];
    const completion = entry?.deletedAt == null && entry?.itemId === item.item.id
      && entry.occurrenceDate === item.occurrenceKey ? entry : null;
    return {
      item: item.item, key, completion, occurrence: item.occurrenceKey,
      done: item.state === 'DONE', actualMinutes: completion?.actualMinutes ?? null,
    };
  }
</script>

{#snippet row(item: PlannedOccurrence)}
  {const date = $derived(item.occurrenceDate || planView.selectedDate)}
  <TaskRow row={taskRow(item)} {busy}
    dateLabel={planView.mode === 'KANBAN' ? item.occurrenceDate ? formatJalali(date, 'short') : 'صندوق ورودی' : undefined}
    ontoggle={(row) => toggle(row, date)}
    onedit={(trigger, task) => openEditor(trigger, task, date)}
    onrowaction={(kind, row, trigger) => rowAction(kind, row, trigger, date)} />
{/snippet}

<div class="plan">
  <h2 class="route-heading">برنامه‌ریز</h2>
  <PlanToolbar subjects={query.subjects} subjectId={query.subjectId}
    ondate={(trigger) => { dateTrigger = trigger; dateOpen = true; }} />
  {#if !query.rows.length}
    <p role="status">{!query.hasItems ? 'هنوز وظیفه‌ای برای برنامه نداری'
      : query.subjectId && query.hasFrameItems ? 'با این فیلتر وظیفه‌ای نیست' : 'برنامه این بازه خالی است'}</p>
  {/if}
  {#if planView.mode === 'KANBAN'}
    <PlanBoard rows={query.rows} {row} />
  {:else if planView.mode === 'CALENDAR'}
    <PlanCalendar groups={query.groups} {row} onadd={add} oncap={showCap} />
  {:else}
    <PlanList groups={query.groups} inbox={query.inbox} {row} onadd={add} oncap={showCap} />
  {/if}
  <Burnup points={query.burnup} />
</div>

<Sheet open={dateOpen} title="انتخاب تاریخ" returnFocus={dateTrigger} onclose={() => { dateOpen = false; }}>
  <JalaliDialog value={planView.selectedDate} today={planView.today} required
    onpick={(date) => { if (date) planView.setDate(date); dateOpen = false; }} />
</Sheet>

<Sheet open={capOpen} title="ظرفیت روز" returnFocus={capTrigger} onclose={() => { if (!saving) capOpen = false; }}>
  <form class="task-picker" onsubmit={(event) => { event.preventDefault(); void saveCap(); }}>
    <label>ظرفیت به دقیقه
      <output>{formatDuration(capMinutes)}</output>
      <input type="range" dir="ltr" min="0" max={capMax} step="1" bind:value={capMinutes} disabled={saving}
        aria-valuetext={formatDuration(capMinutes)} />
    </label>
    {#if capError}<p class="invalid" role="alert">ذخیره نشد. دوباره تلاش کن.</p>{/if}
    <button class="shell-action confirm" type="submit" disabled={saving || busy}>ذخیره</button>
  </form>
</Sheet>

<style>
  .plan { display: grid; gap: var(--space-3); min-inline-size: 0; }
  p { margin: 0; color: var(--md-on-surface-variant); }
  input[type='range'] { inline-size: 100%; margin: 0; accent-color: var(--md-primary); min-block-size: var(--target-min); }
</style>
