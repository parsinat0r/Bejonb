<script lang="ts">
  import { addDays } from '../domain/date/gregorian';
  import { formatJalali } from '../domain/date/jalali';
  import { activeGoals, activeSubjects, applyGoal } from '../domain/engine/goal-selectors';
  import type { GoalEvent, GoalKind, IsoDate } from '../domain/model';
  import { app } from '../state/app.svelte';
  import JalaliDialog from '../../routes/today/JalaliDialog.svelte';
  import Sheet from './Sheet.svelte';

  let { open, today, returnFocus, onclose }: {
    open: boolean; today: IsoDate; returnFocus: HTMLElement | null; onclose: () => void;
  } = $props();
  const goals = $derived(app.repository ? activeGoals(app.repository) : []);
  const groups = $derived(app.repository ? activeSubjects(app.repository) : []);
  let editing = $state.raw<GoalEvent>();
  let title = $state('');
  let target = $state<IsoDate | null>(null);
  const targetDate = $derived(target ?? addDays(today, 1));
  let kind = $state<GoalKind>('EXAM');
  let subject = $state('');
  let notes = $state('');
  let primary = $state(false);
  let error = $state('');
  let busy = $state(false);
  let confirm = $state(false);
  let picking = $state(false);
  let dateButton = $state<HTMLButtonElement>();

  function pick(goal?: GoalEvent) {
    editing = goal;
    title = goal?.title ?? '';
    target = goal?.targetDate ?? null;
    kind = goal?.kind ?? 'EXAM';
    subject = goal?.subjectId ?? '';
    notes = goal?.notes ?? '';
    primary = goal?.isPrimaryCountdown ?? false;
    error = '';
    confirm = false;
  }

  async function save(remove = false) {
    const repo = app.repository;
    if (!repo || busy || (!remove && !title.trim())) return;
    busy = true;
    error = '';
    try {
      if (remove && editing) await repo.saveGoal({ ...editing, deletedAt: Date.now() });
      else await applyGoal(repo, {
        id: editing?.id, title, targetDate, kind, subjectId: subject || null,
        planId: editing?.planId ?? null, notes, isPrimaryCountdown: primary,
      });
      pick();
    } catch { error = 'ذخیره نشد. دوباره تلاش کن.'; }
    finally { busy = false; }
  }
</script>

<Sheet {open} {returnFocus} title="مدیریت هدف‌ها" onclose={() => { if (!busy) { pick(); onclose(); } }}>
  <div class="goal-list">
    {#each goals as goal (goal.id)}
      <button class="shell-action" type="button" disabled={busy} aria-pressed={editing?.id === goal.id}
        onclick={() => pick(goal)}>{goal.title}</button>
    {/each}
    {#if editing}<button class="shell-action" type="button" disabled={busy} onclick={() => pick()}>هدف جدید</button>{/if}
  </div>
  <form class="task-picker" onsubmit={(event) => { event.preventDefault(); void save(); }}>
    <label>عنوان هدف<input required maxlength="160" bind:value={title} disabled={busy} /></label>
    <button class="shell-action" type="button" aria-label="تاریخ هدف" bind:this={dateButton} disabled={busy}
      onclick={() => { picking = true; }}>{formatJalali(targetDate, 'long')}</button>
    <label>نوع هدف<select bind:value={kind} disabled={busy}>
      <option value="EXAM">آزمون</option><option value="MILESTONE">نقطه عطف</option><option value="DEADLINE">مهلت تحویل</option>
    </select></label>
    <label>گروه<select bind:value={subject} disabled={busy}>
      <option value="">عمومی</option>
      {#if subject && !groups.some((group) => group.id === subject)}<option value={subject}>عمومی (گروه قبلی)</option>{/if}
      {#each groups as group (group.id)}<option value={group.id}>{group.name}</option>{/each}
    </select></label>
    <label>یادداشت<textarea bind:value={notes} disabled={busy}></textarea></label>
    <label class="primary"><input type="checkbox" bind:checked={primary} disabled={busy} /> شمارش معکوس اصلی</label>
    {#if error}<p role="alert">{error}</p>{/if}
    <button class="shell-action confirm" type="submit" disabled={busy || !title.trim()}>ذخیره هدف</button>
    {#if editing}
      {#if confirm}
        <button class="shell-action" type="button" disabled={busy} onclick={() => { confirm = false; }}>انصراف</button>
        <button class="shell-action destructive" type="button" disabled={busy} onclick={() => save(true)}>تایید حذف هدف</button>
      {:else}
        <button class="shell-action destructive" type="button" disabled={busy} onclick={() => { confirm = true; }}>حذف هدف</button>
      {/if}
    {/if}
  </form>
</Sheet>
<Sheet open={picking} returnFocus={dateButton} title="انتخاب تاریخ" onclose={() => { picking = false; }}>
  {#if picking}<JalaliDialog {today} value={targetDate} required onpick={(value) => { if (value) target = value; picking = false; }} />{/if}
</Sheet>

<style>
  .goal-list { display:grid; gap:var(--space-2); margin-block-end:var(--space-3); }
  .goal-list button { overflow-wrap:anywhere; }
  .task-picker .primary { display:flex; min-block-size:var(--target-min); align-items:center; }
  .task-picker .primary input { inline-size:1.25rem; min-block-size:0; }
  .destructive, [role='alert'] { color:var(--md-error); }
</style>
