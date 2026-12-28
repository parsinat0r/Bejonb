<script lang="ts">
  import { measureBottomBar } from '../../lib/ui/bottom-bar';
  import { formatJalali } from '../../lib/domain/date/jalali';
  import { availableMoveScopes, batchScopes, type BatchMove } from '../../lib/domain/engine/overdue-triage';
  import type { PlannedOccurrence } from '../../lib/domain/engine/plan-projection';
  import { isRecurring } from '../../lib/domain/engine/recurrence';
  import type { EditScope } from '../../lib/domain/engine/task-actions';
  import type { CompletionMap, IsoDate } from '../../lib/domain/model';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { formatDuration } from '../../lib/domain/text/duration';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import JalaliDialog from '../today/JalaliDialog.svelte';
  import ScopeDialog from '../today/ScopeDialog.svelte';

  let { selected, today, blocked, completions, onclear, onapply }: {
    selected: PlannedOccurrence[]; today: IsoDate; blocked: boolean; completions: CompletionMap;
    onclear: () => void; onapply: (moves: BatchMove[]) => Promise<void>;
  } = $props();
  let open = $state(false);
  let scopeOpen = $state(false);
  let trigger = $state<HTMLElement>();
  let scopeTrigger = $state<HTMLElement>();
  let target = $state<IsoDate>();
  let saving = $state(false);
  let error = $state(false);
  let applied = false;
  const hasSeries = $derived(selected.some(({ item }) => isRecurring(item)));
  const collision = $derived(selected.some((row) => row.occurrenceDate === target));
  const scopes = $derived(target ? batchScopes.filter((scope) => selected.every((row) =>
    !isRecurring(row.item) || availableMoveScopes(row.item, row.occurrenceDate, target!, completions).includes(scope))) : []);

  $effect(() => {
    if (!selected.length) { scopeOpen = false; open = false; }
  });

  function show(button: HTMLElement) {
    trigger = button;
    target = undefined;
    error = false;
    open = true;
  }

  async function apply(scope: EditScope) {
    if (!target || !selected.length || collision || saving || blocked) return;
    const date = target;
    saving = true;
    error = false;
    try {
      await onapply(selected.map((row) => ({
        itemId: row.item.id, fromDate: row.occurrenceDate, toDate: date,
        scope: isRecurring(row.item) ? scope : 'ALL',
      })));
      if (scopeOpen) {
        applied = true;
        scopeOpen = false;
      } else {
        onclear();
        open = false;
      }
    } catch {
      error = true;
    } finally {
      saving = false;
    }
  }
</script>

{#if selected.length}
  <section {@attach measureBottomBar('batch')} class="bar" aria-label="انتخاب گروهی">
    <strong role="status">{toPersianDigits(selected.length)} وظیفه</strong>
    <button type="button" class="shell-action" disabled={blocked || saving} onclick={(event) => show(event.currentTarget)}>انتقال گروهی</button>
    <button type="button" class="shell-action" disabled={saving} onclick={onclear}>لغو انتخاب</button>
  </section>
{/if}

<Sheet {open} title="انتقال گروهی" returnFocus={trigger} onclose={() => { if (!saving) open = false; }}>
  {#if open}
    {#if target}
      <p>{toPersianDigits(selected.length)} وظیفه · {formatDuration(selected.reduce((sum, row) => sum + row.item.estimatedMinutes, 0))}</p>
      <p>به {formatJalali(target, 'short')}</p>
      <ul>
        {#each selected as row (row.item.id)}
          <li><bdi>{row.item.title}</bdi> · {row.occurrenceDate ? formatJalali(row.occurrenceDate, 'short') : 'صندوق ورودی'}</li>
        {/each}
      </ul>
      {#if collision}<p role="alert">تاریخ مقصد باید با تاریخ وظایف انتخاب‌شده فرق داشته باشد.</p>{/if}
      {#if error}<p role="alert">انتقال انجام نشد. انتخاب را بررسی کن و دوباره تلاش کن.</p>{/if}
      <div class="actions">
        <button type="button" class="shell-action" disabled={saving} onclick={() => { target = undefined; }}>تغییر تاریخ</button>
        <button type="button" class="shell-action confirm" disabled={collision || saving || blocked}
          onclick={(event) => {
            if (hasSeries) { scopeTrigger = event.currentTarget; scopeOpen = true; }
            else void apply('ALL');
          }}>اعمال انتقال</button>
      </div>
    {:else}
      <JalaliDialog value={today} {today} required onpick={(date) => { if (date) target = date; }} />
    {/if}
  {/if}
</Sheet>

<ScopeDialog open={scopeOpen} kind="move" busy={saving || blocked} allowed={scopes} returnFocus={scopeTrigger}
  error={error ? 'انتقال انجام نشد. انتخاب را بررسی کن و دوباره تلاش کن.' : null}
  onselect={apply} onclose={() => { scopeOpen = false; }}
  onclosed={() => { if (applied) { applied = false; onclear(); open = false; } }} />

<style>
  .bar {
    display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap;
    position: fixed; z-index: 2;
    inset-block-end: var(--bottom-batch-start);
    inset-inline: max(var(--space-4), env(safe-area-inset-left), env(safe-area-inset-right));
    max-inline-size: 34rem; margin-inline: auto; padding: var(--space-2);
    background: var(--md-surface-container-high); color: var(--md-on-surface);
    border-radius: var(--radius-control);
  }
  .actions { display: flex; gap: var(--space-2); flex-wrap: wrap; }
  .confirm { background: var(--md-primary); color: var(--md-on-primary); }
  p { margin-block: 0 var(--space-2); }
  [role='alert'] { color: var(--md-error); }
</style>
