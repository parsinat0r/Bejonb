<script lang="ts">
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { formatDuration } from '../../lib/domain/text/duration';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import type { BatchMove, TriageCandidate } from '../../lib/domain/engine/overdue-triage';
  import Sheet from '../../lib/ui/Sheet.svelte';

  type RecoveryRow = TriageCandidate & { title: string; minutes: number; recurring: boolean };
  let { open, rows, trigger, onclose, onapply }: {
    open: boolean; rows: RecoveryRow[]; trigger?: HTMLElement; onclose: () => void;
    onapply: (moves: BatchMove[]) => Promise<void>;
  } = $props();

  let chosen = $state.raw(new Set<string>());
  let busy = $state(false);
  let error = $state(false);
  const movable = $derived(rows.filter((row) => row.suggestedDate !== null));
  const unmovable = $derived(rows.filter((row) => row.suggestedDate === null));
  const picked = $derived(movable.filter((row) => chosen.has(row.itemId)));

  $effect(() => {
    if (open) { chosen = new Set(); error = false; }
  });

  function change(id: string, checked: boolean) {
    const next = new Set(chosen);
    if (checked) next.add(id);
    else next.delete(id);
    chosen = next;
  }

  async function apply() {
    if (!picked.length || busy) return;
    busy = true;
    error = false;
    try {
      await onapply(picked.map((row) => ({
        itemId: row.itemId, fromDate: row.occurrenceDate, toDate: row.suggestedDate!,
        scope: row.recurring ? 'THIS_ONLY' : 'ALL',
      })));
      onclose();
    } catch {
      error = true;
    } finally {
      busy = false;
    }
  }
</script>

<Sheet {open} fit title="برای چه روزی بذاریم؟" returnFocus={trigger} onclose={() => { if (!busy) onclose(); }}>
  <div class="scope-row">
    <p class="scope-note">پیشنهادها برای همهٔ گروه‌هاست.</p>
    {#if movable.length > 1}
      <button type="button" class="toggle-all" disabled={busy}
        onclick={() => { chosen = picked.length === movable.length ? new Set() : new Set(movable.map((r) => r.itemId)); }}>
        {picked.length === movable.length ? 'لغو همه' : 'انتخاب همه'}
      </button>
    {/if}
  </div>
  {#if movable.length}
    <h3 class="group-title">قابل انتقال ({toPersianDigits(movable.length)})</h3>
    <ul>
      {#each movable as row (row.itemId)}
        <li>
          <label>
            <input type="checkbox" checked={chosen.has(row.itemId)}
              disabled={busy} onchange={(event) => change(row.itemId, event.currentTarget.checked)} />
            <span><bdi>{row.title}</bdi> · {row.reason === 'OVERDUE' ? 'عقب‌افتاده' : 'بیش از ظرفیت'}</span>
          </label>
          <p>انتقال از {formatJalali(row.occurrenceDate, 'short')} به {formatJalali(row.suggestedDate!, 'short')} ·
            {formatDuration(row.minutes)}</p>
        </li>
      {/each}
    </ul>
  {/if}
  {#if unmovable.length}
    <h3 class="group-title">در ۷ روز آینده جا نمی‌شه ({toPersianDigits(unmovable.length)})</h3>
    <ul>
      {#each unmovable as row (row.itemId)}
        <li>
          <p><bdi>{row.title}</bdi> · {row.reason === 'OVERDUE' ? 'عقب‌افتاده' : 'بیش از ظرفیت'}</p>
          <p>تا هفت روز آینده جا پیدا نشد.</p>
        </li>
      {/each}
    </ul>
  {/if}
  {#snippet footer()}
    {#if error}<p role="alert">پیشنهادها تغییر کردند یا ذخیره انجام نشد. دوباره تلاش کن.</p>{/if}
    <p>{toPersianDigits(picked.length)} وظیفه · {formatDuration(picked.reduce((sum, row) => sum + row.minutes, 0))}</p>
    <div class="actions">
      <button type="button" class="shell-action" disabled={busy} onclick={onclose}>بعداً</button>
      <button type="button" class="shell-action confirm" disabled={busy || !picked.length} onclick={apply}>انتقال {toPersianDigits(picked.length)} وظیفه</button>
    </div>
  {/snippet}
</Sheet>

<style>
  .scope-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-block-end: var(--space-2); }
  .scope-note { margin: 0; font-size: 0.85rem; }
  .toggle-all { min-block-size: var(--target-min); padding-inline: 10px; border: 1px solid var(--md-outline-variant); border-radius: 999px; background: transparent; font: var(--type-label-m); cursor: pointer; }
  .group-title { margin: var(--space-2) 0 var(--space-1); font-size: 0.92rem; }
  ul { display: grid; gap: var(--space-2); padding: 0; margin: 0; list-style: none; }
  li { padding: var(--space-2); border-block-end: 1px solid var(--md-outline-variant); overflow-wrap: anywhere; }
  label { display: flex; align-items: center; gap: var(--space-2); min-block-size: var(--target-min); }
  input { accent-color: var(--md-primary); }
  p { margin: 0; color: var(--md-on-surface-variant); }
  .actions { display: flex; gap: var(--space-2); flex-wrap: wrap; }
  .confirm { background: var(--md-primary); color: var(--md-on-primary); }
  [role='alert'] { color: var(--md-error); }
</style>
