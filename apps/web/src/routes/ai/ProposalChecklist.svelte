<script lang="ts">
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import type { ProposalPlan } from '../../lib/ai/types';

  let { plan, busy = false, onapply, oncancel }: {
    plan: ProposalPlan;
    busy?: boolean;
    onapply: (selected: Set<string>) => void;
    oncancel: () => void;
  } = $props();

  let selected = $state<Set<string>>(new Set());
  let lastPlan: ProposalPlan | null = null;
  $effect(() => {
    if (plan !== lastPlan) {
      lastPlan = plan;
      selected = new Set(plan.rows.filter((r) => r.defaultSelected).map((r) => r.rowId));
    }
  });

  function toggle(rowId: string) {
    const next = new Set(selected);
    if (next.has(rowId)) next.delete(rowId);
    else next.add(rowId);
    selected = next;
  }
</script>

<div class="checklist">
  <p class="summary">{plan.summaryFa}</p>
  <ul class="rows">
    {#each plan.rows as row (row.rowId)}
      <li class={['row', { warn: row.status === 'needsAttention', danger: row.kind === 'deleteTask' }]}>
        <label>
          <input
            type="checkbox"
            checked={selected.has(row.rowId)}
            disabled={busy || row.status === 'needsAttention'}
            onchange={() => toggle(row.rowId)}
          />
          <span class="copy">
            <strong>{row.targetLabel}</strong>
            {#if row.detail}<span>{row.detail}</span>{/if}
            {#if row.implicitGroup}<span class="meta">گروه «{row.implicitGroup}» هم ساخته می‌شه.</span>{/if}
            {#if row.issue}<span class="issue">{row.issue}</span>{/if}
          </span>
        </label>
      </li>
    {/each}
  </ul>

  <div class="actions">
    <button type="button" class="btn" disabled={busy} onclick={oncancel}>انصراف</button>
    <button type="button" class="btn primary" disabled={busy || selected.size === 0} onclick={() => onapply(selected)}>
      اعمال {toPersianDigits(selected.size)} مورد
    </button>
  </div>
</div>

<style>
  .checklist { display: grid; gap: var(--space-3); }
  .summary { margin: 0; font-weight: 600; }
  .rows { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-2); }
  .row { padding: var(--space-2) var(--space-3); border-radius: var(--radius-control); background: var(--md-surface-container-high); }
  .row.warn { opacity: 0.7; }
  .row.danger { border-inline-start: 3px solid var(--md-error); }
  label { display: flex; align-items: start; gap: var(--space-2); min-block-size: var(--target-min); cursor: pointer; }
  .copy { display: grid; gap: 0.1rem; font-size: 0.9rem; }
  .meta { color: var(--md-primary); font-size: 0.82rem; }
  .issue { color: var(--md-error); font-size: 0.82rem; }
  .actions { display: flex; gap: var(--space-2); }
  .btn { flex: 1; min-block-size: var(--target-min); border: 0; border-radius: var(--radius-control); font: inherit; font-weight: 600; cursor: pointer; background: var(--md-surface-container-high); color: inherit; }
  .btn.primary { background: var(--md-primary); color: var(--md-on-primary); }
</style>
