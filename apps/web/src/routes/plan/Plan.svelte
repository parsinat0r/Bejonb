<script lang="ts">
  import { type Component, type ComponentProps } from 'svelte';
  import { app } from '../../lib/state/app.svelte';
  import { createPlanQuery, planView, type PlanDayGroup } from '../../lib/state/plan-view.svelte';
  import { pushUndo } from '../../lib/state/undo.svelte';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { formatDuration } from '../../lib/domain/text/duration';
  import { applyBatchMove, overdueCandidates, type BatchMove } from '../../lib/domain/engine/overdue-triage';
  import { selectNextAction } from '../../lib/domain/engine/next-action';
  import { isRecurring } from '../../lib/domain/engine/recurrence';
  import { trackSheetBack } from '../../lib/ui/sheet-history';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';
  import type { IsoDate, StudyItem, StudyItemStatus } from '../../lib/domain/model';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import JalaliDialog from '../today/JalaliDialog.svelte';
  import TaskRow from '../today/TaskRow.svelte';
  import type { TodayOccurrence } from '../today/today-selectors';
  import Burnup from './Burnup.svelte';
  import PlanBoard from './PlanBoard.svelte';
  import PlanCalendar from './PlanCalendar.svelte';
  import PlanList from './PlanList.svelte';
  import PlanToolbar from './PlanToolbar.svelte';
  import BacklogSheet from './BacklogSheet.svelte';
  import BatchBar from './BatchBar.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import PageHeader from '../../lib/ui/PageHeader.svelte';

  let ReviewComp = $state.raw<Component<{ today: IsoDate; onsessionchange?: (active: boolean) => void }> | null>(null);
  let reviewLoading = $state(false);
  let reviewLoadError = $state(false);
  let reviewSessionActive = $state(false);

  function ensureReview() {
    if (ReviewComp || reviewLoading) return;
    reviewLoading = true;
    reviewLoadError = false;
    import('./ReviewMode.svelte')
      .then((m) => { ReviewComp = m.default; })
      .catch(() => { reviewLoadError = true; })
      .finally(() => { reviewLoading = false; });
  }

  $effect(() => {
    if (planView.mode === 'REVIEW') ensureReview();
    else reviewSessionActive = false;
  });

  let { busy, active = true, openEditor, toggle, rowAction, onai, ondirectfocus }: {
    busy: boolean;
    active?: boolean;
    openEditor: (trigger: HTMLElement, item: StudyItem | null, date: IsoDate) => void;
    toggle: (row: TodayOccurrence, date: IsoDate) => void;
    rowAction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement, date: IsoDate) => void;
    onai?: (trigger: HTMLElement) => void;
    ondirectfocus?: (item: StudyItem, date: IsoDate, trigger: HTMLElement) => void;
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
  let selected = $state.raw<PlannedOccurrence[]>([]);
  let selectionContext = $state('');
  let moving = $state(false);
  let releaseSelection: (() => void) | undefined;
  const context = $derived(JSON.stringify([planView.mode, planView.frame, query.subjectId, planView.selectedDate]));

  let recoveryOpen = $state(false);
  let recoveryTrigger = $state<HTMLElement>();
  let recoveryRows = $state.raw<ComponentProps<typeof BacklogSheet>['rows']>([]);
  const suggestions = $derived(overdueCandidates(query.input, planView.today));
  const overdueCount = $derived(suggestions.filter((c) => c.reason === 'OVERDUE').length);
  const overflowCount = $derived(suggestions.filter((c) => c.reason !== 'OVERDUE').length);
  let now = $state(Date.now());
  const next = $derived(selectNextAction(query.input, now));

  $effect(() => {
    if (!active) return;
    planView.refreshToday();
    now = Date.now();
    const refresh = () => {
      if (!document.hidden) { planView.refreshToday(); now = Date.now(); }
    };
    const afterBack = () => queueMicrotask(releaseIfClear);
    window.addEventListener('popstate', afterBack, true);
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(() => { planView.refreshToday(); now = Date.now(); }, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('popstate', afterBack, true);
      releaseSelection?.();
      window.clearInterval(timer);
    };
  });

  $effect(() => {
    if (!moving && selectionContext && (context !== selectionContext
      || selected.some((row) => !query.rows.some((candidate) => sameRow(row, candidate))))) clearSelection();
  });

  function sameRow(a: PlannedOccurrence, b: PlannedOccurrence) {
    return a.item.id === b.item.id && a.occurrenceDate === b.occurrenceDate;
  }

  function releaseIfClear() {
    // When a picker is closing, its own Back entry needs to pop first.
    if (!selected.length && !document.querySelector('dialog[open]')) {
      releaseSelection?.();
      releaseSelection = undefined;
    }
  }

  function clearSelection() {
    selected = [];
    selectionContext = '';
    releaseIfClear();
  }

  function select(row: PlannedOccurrence) {
    if (busy) return;
    if (selected.some((item) => sameRow(item, row))) {
      selected = selected.filter((item) => !sameRow(item, row));
      if (!selected.length) clearSelection();
      return;
    }
    if (!selected.length) {
      selectionContext = context;
      releaseSelection ??= trackSheetBack(clearSelection);
    }
    selected = [...selected.filter(({ item }) => item.id !== row.item.id), row];
  }

  function showRecovery(trigger: HTMLElement) {
    const byId = new Map(query.input.items.map((item) => [item.id, item]));
    recoveryRows = suggestions.flatMap((candidate) => {
      const item = byId.get(candidate.itemId);
      return item ? [{ ...candidate, title: item.title, minutes: item.estimatedMinutes, recurring: isRecurring(item) }] : [];
    });
    recoveryTrigger = trigger;
    recoveryOpen = true;
  }

  async function applyMoves(moves: BatchMove[], recovery = false) {
    const repo = app.repository;
    if (!repo || busy) throw new Error('Batch write unavailable');
    if (recovery && moves.some((move) => !suggestions.some((candidate) => candidate.itemId === move.itemId
      && candidate.occurrenceDate === move.fromDate && candidate.suggestedDate === move.toDate))) {
      throw new Error('Recovery preview has changed');
    }
    moving = true;
    try {
      const { undo } = await applyBatchMove(repo, moves);
      selectionContext = '';
      pushUndo(recovery ? 'ساماندهی انجام شد' : 'انتقال گروهی انجام شد', undo, undefined, { coalesce: false });
    } finally {
      moving = false;
    }
  }

  function showCap(trigger: HTMLElement, group: PlanDayGroup) {
    capTrigger = trigger;
    capDate = group.date;
    capMinutes = group.snapshot.capMinutes;
    capMax = Math.max(1440, capMinutes);
    capError = false;
    capOpen = true;
  }

  async function setStatus(item: StudyItem, status: StudyItemStatus) {
    const repo = app.repository;
    if (!repo || busy || saving) return;
    const prev = item.status;
    saving = true;
    try {
      await repo.saveItem({ ...item, status, updatedAt: Date.now() }, { rollbackOnFailure: true });
      pushUndo('وضعیت وظیفه تغییر کرد', () => repo.saveItem({ ...item, status: prev, updatedAt: Date.now() }, { rollbackOnFailure: true }));
    } finally {
      saving = false;
    }
  }

  async function scheduleInbox(itemId: string, targetDate: IsoDate) {
    const repo = app.repository;
    if (!repo || busy || saving) return;
    saving = true;
    try {
      const { undo } = await applyBatchMove(repo, [{ itemId, fromDate: '', toDate: targetDate, scope: 'ALL' }]);
      pushUndo(`به ${formatJalali(targetDate, 'short')} منتقل شد`, undo, undefined, { coalesce: false });
    } finally {
      saving = false;
    }
  }

  async function saveCap(nextCap: number | null = capMinutes) {
    const repo = app.repository;
    if (!repo || busy || saving) return;
    if (nextCap !== null && (!Number.isInteger(nextCap) || nextCap < 0 || nextCap > capMax)) return;
    const date = capDate;
    const previous = app.dayOverrides[date]?.customCapMinutes ?? null;
    saving = true;
    capError = false;
    try {
      await repo.updateDayCap(date, nextCap);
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

<svelte:window onkeydown={(event) => {
  if (active && event.key === 'Escape' && selected.length && !document.querySelector('dialog[open]')) clearSelection();
}} />

{#snippet row(item: PlannedOccurrence)}
  {const date = $derived(item.occurrenceDate || planView.selectedDate)}
  <TaskRow row={taskRow(item)} {busy}
    onlongpress={() => select(item)}
    selected={selected.length ? selected.some((row) => sameRow(row, item)) : undefined}
    dateLabel={planView.mode === 'KANBAN' ? item.occurrenceDate ? formatJalali(date, 'short') : 'صندوق ورودی' : undefined}
    ontoggle={(row) => toggle(row, date)}
    onplay={ondirectfocus && item.occurrenceDate ? (task, trigger) => ondirectfocus(task, date, trigger) : undefined}
    onedit={(trigger, task) => openEditor(trigger, task, date)}
    onrowaction={(kind, row, trigger) => rowAction(kind, row, trigger, date)} />
{/snippet}

<div class="plan">
  <PageHeader>
    <h2 class="route-heading">برنامه‌ریز</h2>
    {#snippet actions()}
      {#if onai && !(planView.mode === 'REVIEW' && reviewSessionActive) && !selected.length}
        <button type="button" class="ph-btn" aria-label="دستیار هوش مصنوعی" onclick={(event) => onai(event.currentTarget)}>
          <Icon name="sparkles" size={20} />
        </button>
      {/if}
    {/snippet}
  </PageHeader>
  {#if !(planView.mode === 'REVIEW' && reviewSessionActive)}
    <PlanToolbar subjects={query.subjects} subjectId={query.subjectId}
      ondate={(trigger) => { dateTrigger = trigger; dateOpen = true; }} />
  {/if}
  {#if planView.mode === 'REVIEW'}
    {#if ReviewComp}
      <ReviewComp today={planView.today} onsessionchange={(value) => { reviewSessionActive = value; }} />
    {:else if reviewLoadError}
      <div role="alert">
        <p>جعبه مرور باز نشد.</p>
        <button type="button" class="shell-action" onclick={ensureReview}>تلاش دوباره</button>
      </div>
    {:else}
      <p role="status">در حال بارگیری جعبه مرور…</p>
    {/if}
  {:else}
    {#if next || suggestions.length}
      <div class="triage-tiles" inert={selected.length > 0}>
        {#if next}
          <button type="button" class="triage-tile next" disabled={busy} aria-label={`ویرایش قدم بعدی: ${next.item.title}`}
            onclick={(event) => next && openEditor(event.currentTarget, next.item, next.occurrenceDate)}>
            <span class="triage-icon"><Icon name="flag" size={18} /></span>
            <span class="triage-copy"><strong>قدم بعدی</strong><small>{next.item.title}</small></span>
          </button>
        {/if}
        {#if suggestions.length}
          <button type="button" class={['triage-tile', 'triage-manage', { 'is-over': overflowCount > 0 }]} disabled={busy} onclick={(event) => showRecovery(event.currentTarget)}>
            <span class="triage-icon"><Icon name={overflowCount > 0 ? 'warning' : 'tune'} size={18} /></span>
            <span class="triage-copy">
              <strong>ساماندهی · همه گروه‌ها</strong>
              <small class="tabular-fa">
                {#if overdueCount}{toPersianDigits(overdueCount)} عقب‌افتاده{/if}{#if overdueCount && overflowCount} · {/if}{#if overflowCount}{toPersianDigits(overflowCount)} بیش از ظرفیت{/if}
              </small>
            </span>
          </button>
        {/if}
      </div>
    {/if}
    {#if !query.rows.length}
      <p role="status">{!query.hasItems ? 'هنوز وظیفه‌ای برای برنامه نداری'
        : query.subjectId && query.hasFrameItems ? 'با این فیلتر وظیفه‌ای نیست' : 'برنامه این بازه خالی است'}</p>
    {/if}
    {#if planView.mode === 'KANBAN'}
      <PlanBoard rows={query.rows} inbox={query.inbox} {row} onstatus={setStatus} onschedule={scheduleInbox} />
    {:else if planView.mode === 'CALENDAR'}
      <PlanCalendar groups={query.groups} {row} onadd={add} oncap={showCap} />
    {:else}
      <PlanList groups={query.groups} inbox={query.inbox} {row} onadd={add} oncap={showCap} />
      <Burnup points={query.burnup} />
    {/if}
  {/if}
</div>

<BatchBar selected={active ? selected : []} today={planView.today} blocked={busy} completions={query.input.completions}
  onclear={clearSelection} onapply={applyMoves} />
<BacklogSheet open={recoveryOpen} rows={recoveryRows} trigger={recoveryTrigger}
  onclose={() => { recoveryOpen = false; }} onapply={(moves) => applyMoves(moves, true)} />

<Sheet open={dateOpen} title="انتخاب تاریخ" returnFocus={dateTrigger} onclose={() => { dateOpen = false; }}>
  <JalaliDialog value={planView.selectedDate} today={planView.today} required
    onpick={(date) => { if (date) planView.setDate(date); dateOpen = false; }} />
</Sheet>

<Sheet open={capOpen} title="ظرفیت روز" returnFocus={capTrigger} onclose={() => { if (!saving) capOpen = false; }}>
  <form class="task-picker" onsubmit={(event) => { event.preventDefault(); void saveCap(); }}>
    <label>ظرفیت به دقیقه
      <output>{formatDuration(capMinutes)}</output>
      <input type="number" dir="ltr" min="0" max={capMax} step="1" bind:value={capMinutes} disabled={saving} aria-label="دقیقه ظرفیت روز" />
      <input type="range" dir="ltr" min="0" max={capMax} step="1" bind:value={capMinutes} disabled={saving}
        aria-valuetext={formatDuration(capMinutes)} />
    </label>
    {#if !Number.isInteger(capMinutes) || capMinutes < 0 || capMinutes > capMax}
      <p class="invalid" role="alert">ظرفیت باید عدد صحیح بین ۰ تا {capMax} باشه.</p>
    {/if}
    {#if capError}<p class="invalid" role="alert">ذخیره نشد. دوباره تلاش کن.</p>{/if}
    <div class="plan-actions">
      <button class="shell-action confirm" type="submit" disabled={saving || busy || !Number.isInteger(capMinutes) || capMinutes < 0 || capMinutes > capMax}>ذخیره</button>
      <button class="shell-action" type="button" disabled={saving || busy} onclick={() => void saveCap(null)}>ظرفیت پیش‌فرض</button>
    </div>
  </form>
</Sheet>

<style>
  .plan-actions { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .plan { display: grid; gap: 12px; min-inline-size: 0; }
  .triage-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 8px; }
  .triage-tile {
    display: flex;
    align-items: center;
    gap: 10px;
    min-block-size: 68px;
    padding: 12px;
    border: 0;
    border-radius: var(--radius-control);
    text-align: start;
    cursor: pointer;
  }
  .triage-tile.next {
    background: color-mix(in srgb, var(--md-primary-container) 75%, transparent);
    color: var(--md-on-primary-container);
  }
  .triage-tile.triage-manage {
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
  }
  .triage-tile.triage-manage.is-over {
    background: color-mix(in srgb, var(--md-error-container) 72%, transparent);
    color: var(--md-on-error-container);
  }
  .triage-icon { display: grid; place-items: center; flex: none; }
  .triage-copy { display: grid; gap: 2px; min-inline-size: 0; }
  .triage-copy strong { font: var(--type-label-l); }
  .triage-copy small { font: var(--type-body-s); opacity: 0.8; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  p { margin: 0; color: var(--md-on-surface-variant); }
  input[type='range'] { inline-size: 100%; margin: 0; accent-color: var(--md-primary); min-block-size: var(--target-min); }
</style>
