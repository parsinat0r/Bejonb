<script lang="ts">
  import { type Component, type ComponentProps } from 'svelte';
  import { app } from '../../lib/state/app.svelte';
  import { createPlanQuery, planView, type PlanDayGroup } from '../../lib/state/plan-view.svelte';
  import { inboxItems, logbookGroups, upcomingDays } from '../../lib/domain/engine/plan-sections';
  import { pushUndo } from '../../lib/state/undo.svelte';
  import { addDays } from '../../lib/domain/date/gregorian';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { formatDuration } from '../../lib/domain/text/duration';
  import { applyBatchMove, overdueCandidates, type BatchMove } from '../../lib/domain/engine/overdue-triage';
  import { isRecurring } from '../../lib/domain/engine/recurrence';
  import { trackSheetBack } from '../../lib/ui/sheet-history';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';
  import type { IsoDate, StudyItem, StudyItemStatus } from '../../lib/domain/model';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import JalaliDialog from '../today/JalaliDialog.svelte';
  import TaskRow from '../today/TaskRow.svelte';
  import type { TodayOccurrence } from '../today/today-selectors';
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
  let BoardComp = $state.raw<Component<{ rows: PlannedOccurrence[]; inbox: PlannedOccurrence[]; row: any; onstatus: any; onschedule: any }> | null>(null);
  let CalComp = $state.raw<Component<{ groups: PlanDayGroup[]; row: any; onadd: any; oncap: any }> | null>(null);
  let ViewsMod = $state<Promise<typeof import('./PlanViews.svelte')>>();
  let BurnupMod = $state<Promise<typeof import('./Burnup.svelte')>>();
  let viewsOpen = $state(false);
  let viewsTrigger = $state<HTMLElement | null>(null);
  let burnupOpen = $state(false);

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
    if (planView.mode === 'KANBAN' && !BoardComp) {
      import('./PlanBoard.svelte').then((m) => { BoardComp = m.default; }).catch(() => {});
    }
    if (planView.mode === 'CALENDAR' && !CalComp) {
      import('./PlanCalendar.svelte').then((m) => { CalComp = m.default; }).catch(() => {});
    }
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
  const context = $derived(JSON.stringify([planView.mode, planView.frame, planView.section, query.subjectId, planView.selectedDate]));

  let recoveryOpen = $state(false);
  let recoveryTrigger = $state<HTMLElement>();
  let recoveryRows = $state.raw<ComponentProps<typeof BacklogSheet>['rows']>([]);
  const suggestions = $derived(overdueCandidates(query.input, planView.today));
  const overdueCount = $derived(suggestions.filter((c) => c.reason === 'OVERDUE').length);
  const overflowCount = $derived(suggestions.filter((c) => c.reason !== 'OVERDUE').length);
  const activeGroupName = $derived(query.subjectId ? query.subjects.find((s) => s.id === query.subjectId)?.name : null);
  const baseMode = $derived(planView.mode === 'LIST' && planView.frame === 'TODAY');
  const upcomingList = $derived(baseMode && planView.section === 'upcoming'
    ? upcomingDays(query.input, planView.upcomingStart, 7, query.subjectId).filter((g) => g.rows.length > 0)
    : []);
  const inboxList = $derived(inboxItems(query.input, query.subjectId));
  const logbookList = $derived(planView.mode === 'LIST' && planView.section === 'logbook'
    ? logbookGroups(query.input, planView.logbookEnd, 30, query.subjectId, planView.logbookEnd === planView.today)
    : []);

  $effect(() => {
    if (!active) return;
    planView.refreshToday();
    const refresh = () => { if (!document.hidden) planView.refreshToday(); };
    const afterBack = () => queueMicrotask(releaseIfClear);
    window.addEventListener('popstate', afterBack, true);
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(() => planView.refreshToday(), 60_000);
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
    selected={selected.length ? selected.some((r) => sameRow(r, item)) : undefined}
    dateLabel={planView.mode === 'KANBAN' ? item.occurrenceDate ? formatJalali(date, 'short') : 'صندوق' : undefined}
    ontoggle={(r) => toggle(r, date)}
    onplay={ondirectfocus && item.occurrenceDate ? (task, trigger) => ondirectfocus(task, date, trigger) : undefined}
    onedit={(trigger, task) => openEditor(trigger, task, date)}
    onrowaction={(kind, r, trigger) => rowAction(kind, r, trigger, date)} />
{/snippet}

<div class="plan">
  <PageHeader>
    <h2 class="route-heading">برنامه‌ریز</h2>
    {#snippet actions()}
      {#if !(planView.mode === 'REVIEW' && reviewSessionActive) && !selected.length}
        {#if onai}
          <button type="button" class="ph-btn" aria-label="دستیار هوش مصنوعی" onclick={(e) => onai(e.currentTarget)}>
            <Icon name="sparkles" size={20} />
          </button>
        {/if}
        <button type="button" class="ph-btn ph-pill" data-tour="views" onclick={(e) => {
          viewsTrigger = e.currentTarget;
          ViewsMod ??= import('./PlanViews.svelte');
          viewsOpen = true;
        }}>
          <span>نمای برنامه</span>
        </button>
      {/if}
    {/snippet}
  </PageHeader>

  {#if !(planView.mode === 'REVIEW' && reviewSessionActive)}
    <PlanToolbar inboxCount={inboxList.length} />
    {#if activeGroupName}
      <button type="button" class="filter-chip" onclick={() => planView.setSubject(null)}>
        <span>گروه {activeGroupName}</span>
        <Icon name="close" size={14} />
      </button>
    {/if}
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
    {#if suggestions.length && baseMode && planView.section === 'day' && planView.selectedDate === planView.today}
      <button type="button" class="triage-line" data-tour="triage" disabled={busy} onclick={(e) => showRecovery(e.currentTarget)}>
        <span class="tabular-fa">
          {#if overdueCount}{toPersianDigits(overdueCount)} وظیفه از قبل مونده{/if}{#if overdueCount && overflowCount} · {/if}{#if overflowCount}{toPersianDigits(overflowCount)} دقیقه بیش از ظرفیت{/if}
        </span>
        <strong>بررسی</strong>
      </button>
    {/if}

    {#if planView.mode === 'KANBAN'}
      {#if BoardComp}
        <BoardComp rows={query.rows} inbox={query.inbox} {row} onstatus={setStatus} onschedule={scheduleInbox} />
      {:else}<p role="status">در حال بارگیری برد…</p>{/if}
    {:else if planView.mode === 'CALENDAR'}
      {#if CalComp}
        <CalComp groups={query.groups} {row} onadd={add} oncap={showCap} />
      {:else}<p role="status">در حال بارگیری ماه…</p>{/if}
    {:else if baseMode && planView.section === 'upcoming'}
      {#each upcomingList as group (group.date)}
        <section class="sec-day" data-plan-day={group.date}>
          <h3>{formatJalali(group.date, 'long')}</h3>
          <ul>{#each group.rows as item (item.item.id + '|' + item.occurrenceKey)}{@render row(item)}{/each}</ul>
        </section>
      {:else}
        <p role="status">هفت روز پیش رو خالیه.</p>
      {/each}
      <div class="pager-btns">
        {#if planView.upcomingStart > addDays(planView.today, 1)}
          <button type="button" class="shell-action" onclick={() => planView.stepUpcoming(-1)}>۷ روز قبل</button>
        {/if}
        <button type="button" class="shell-action" onclick={() => planView.stepUpcoming(1)}>۷ روز بعد</button>
      </div>
    {:else if baseMode && planView.section === 'inbox'}
      {#if inboxList.length}
        <ul>{#each inboxList as item (item.item.id)}{@render row(item)}{/each}</ul>
      {:else}
        <p role="status">صندوقت خالیه. وظایف بدون تاریخ اینجا میان.</p>
      {/if}
    {:else if planView.mode === 'LIST' && planView.section === 'logbook'}
      {#each logbookList as group (group.date || 'undated')}
        <section class="sec-day">
          <h3>{group.date ? formatJalali(group.date, 'long') : 'بدون تاریخ'}</h3>
          <ul>{#each group.rows as item (item.item.id + '|' + item.occurrenceKey)}{@render row(item)}{/each}</ul>
        </section>
      {:else}
        <p role="status">توی این بازه هنوز وظیفه‌ای انجام نشده.</p>
      {/each}
      <button type="button" class="shell-action" onclick={() => planView.stepLogbook(-1)}>۳۰ روز قبل</button>
    {:else}
      {#if !query.rows.length}
        <p role="status">{!query.hasItems ? 'برای امروز چیزی نچیدی.'
          : query.subjectId && query.hasFrameItems ? 'با این گروه چیزی پیدا نشد.' : 'برای این روز برنامه‌ای نداری.'}</p>
      {/if}
      <PlanList groups={query.groups} inbox={query.inbox} {row} onadd={add} oncap={showCap} />
      {#if app.webPreferences.reviewBoxEnabled}
        <button type="button" class="review-entry" onclick={() => planView.setMode('REVIEW')}>
          <span>جعبهٔ مرور</span>
          <Icon name="chevron-left" size={18} />
        </button>
      {/if}
    {/if}
  {/if}
</div>

<BatchBar selected={active ? selected : []} today={planView.today} blocked={busy} completions={query.input.completions}
  onclear={clearSelection} onapply={applyMoves} />
<BacklogSheet open={recoveryOpen} rows={recoveryRows} trigger={recoveryTrigger}
  onclose={() => { recoveryOpen = false; }} onapply={(moves) => applyMoves(moves, true)} />

{#if ViewsMod}
  {#await ViewsMod then { default: PlanViews }}
    <PlanViews open={viewsOpen} subjects={query.subjects} subjectId={query.subjectId} returnFocus={viewsTrigger}
      ondate={() => { dateTrigger = viewsTrigger ?? undefined; dateOpen = true; }}
      onburnup={() => { BurnupMod ??= import('./Burnup.svelte'); burnupOpen = true; }}
      onclose={() => { viewsOpen = false; }} />
  {/await}
{/if}

{#if BurnupMod}
  {#await BurnupMod then { default: Burnup }}
    <Sheet open={burnupOpen} fit title="پیشرفت تجمعی" returnFocus={viewsTrigger} onclose={() => { burnupOpen = false; }}>
      <Burnup points={query.burnup} />
    </Sheet>
  {/await}
{/if}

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
  .plan { display: grid; gap: 10px; min-inline-size: 0; }
  .plan-actions, .pager-btns { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .filter-chip {
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: 40px;
    padding-inline: 12px;
    border: 0;
    border-radius: 999px;
    background: var(--md-secondary-container);
    color: var(--md-on-secondary-container);
    font: var(--type-label-m);
    cursor: pointer;
  }
  .triage-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-block-size: var(--target-min);
    padding: 8px 14px;
    border: 0;
    border-radius: var(--radius-control);
    background: var(--md-surface-container-low);
    color: var(--md-on-surface);
    font: var(--type-body-m);
    cursor: pointer;
  }
  .triage-line strong { color: var(--md-primary); font: var(--type-label-l); }
  .review-entry {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-block-size: var(--target-min);
    padding: 10px 14px;
    border: 0;
    border-radius: var(--radius-control);
    background: var(--md-surface-container-low);
    color: var(--md-on-surface);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .sec-day { display: grid; gap: 6px; }
  .sec-day h3 { margin: 0; font: var(--type-title-s); color: var(--md-on-surface-variant); }
  ul { display: grid; gap: 2px; margin: 0; padding: 0; }
  p { margin: 0; color: var(--md-on-surface-variant); }
  input[type='range'] { inline-size: 100%; margin: 0; accent-color: var(--md-primary); min-block-size: var(--target-min); }
</style>
