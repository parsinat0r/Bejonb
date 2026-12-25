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

  let keep = $state.raw(new Set<string>());
  let busy = $state(false);
  let error = $state(false);
  const picked = $derived(rows.filter((row) => row.suggestedDate !== null && !keep.has(row.itemId)));

  $effect(() => {
    if (open) { keep = new Set(); error = false; }
  });

  function change(id: string, checked: boolean) {
    const next = new Set(keep);
    if (checked) next.delete(id);
    else next.add(id);
    keep = next;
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

<Sheet {open} title="ساماندهی وظایف" returnFocus={trigger} onclose={() => { if (!busy) onclose(); }}>
  <ul>
    {#each rows as row (row.itemId)}
      <li>
        <label>
          <input type="checkbox" checked={row.suggestedDate !== null && !keep.has(row.itemId)}
            disabled={busy || row.suggestedDate === null} onchange={(event) => change(row.itemId, event.currentTarget.checked)} />
          <span><bdi>{row.title}</bdi> · {row.reason === 'OVERDUE' ? 'عقب‌افتاده' : 'بیش از ظرفیت'}</span>
        </label>
        {#if row.suggestedDate}
          <p>کاهش {formatDuration(row.minutes)} در {formatJalali(row.occurrenceDate, 'short')} ·
            افزایش {formatDuration(row.minutes)} در {formatJalali(row.suggestedDate, 'short')}</p>
        {:else}
          <p>تاریخ مناسبی پیدا نشد</p>
        {/if}
      </li>
    {/each}
  </ul>
  {#snippet footer()}
    {#if error}<p role="alert">پیشنهادها تغییر کردند یا ذخیره انجام نشد. دوباره تلاش کن.</p>{/if}
    <p>{toPersianDigits(picked.length)} وظیفه · {formatDuration(picked.reduce((sum, row) => sum + row.minutes, 0))}</p>
    <div class="actions">
      <button type="button" class="shell-action" disabled={busy} onclick={onclose}>انصراف</button>
      <button type="button" class="shell-action" disabled={busy || !picked.length} onclick={apply}>اعمال پیشنهادها</button>
    </div>
  {/snippet}
</Sheet>

<style>
  ul { display: grid; gap: var(--space-2); padding: 0; margin: 0; list-style: none; }
  li { padding: var(--space-2); border-block-end: 1px solid var(--md-outline-variant); overflow-wrap: anywhere; }
  label { display: flex; align-items: center; gap: var(--space-2); min-block-size: var(--target-min); }
  input { accent-color: var(--md-primary); }
  p { margin: 0; color: var(--md-on-surface-variant); }
  .actions { display: flex; gap: var(--space-2); flex-wrap: wrap; }
  [role='alert'] { color: var(--md-error); }
</style>
