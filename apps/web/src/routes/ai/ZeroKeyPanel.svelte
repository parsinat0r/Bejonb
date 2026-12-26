<script lang="ts">
  import { buildAutonomousPrompt, buildCompactContext } from '../../lib/ai/prompt';
  import { parseProposalJson } from '../../lib/ai/parse-proposal';
  import { validateProposal } from '../../lib/ai/validate-proposal';
  import { applyApprovedProposal } from '../../lib/ai/apply-proposal';
  import type { ProposalPlan } from '../../lib/ai/types';
  import { todayIso } from '../../lib/domain/date/gregorian';
  import { app } from '../../lib/state/app.svelte';
  import ProposalChecklist from './ProposalChecklist.svelte';

  let requestText = $state('');
  let pastedJson = $state('');
  let promptOut = $state('');
  let plan = $state.raw<ProposalPlan | null>(null);
  let status = $state('');
  let error = $state('');
  let busy = $state(false);

  async function copyPrompt() {
    if (!app.repository) return;
    error = '';
    const snap = app.repository.exportSnapshot();
    const today = todayIso();
    promptOut = buildAutonomousPrompt(requestText, buildCompactContext(snap, today));
    try {
      await navigator.clipboard.writeText(promptOut);
      status = 'متن درخواست کپی شد. قبل از ارسال به سرویس خارجی، محتواش رو بررسی کن.';
    } catch {
      status = 'کپی خودکار انجام نشد؛ متن زیر رو دستی انتخاب و کپی کن.';
    }
  }

  function parseInput() {
    if (!app.repository) return;
    error = '';
    status = '';
    const parsed = parseProposalJson(pastedJson);
    if (!parsed.ok) {
      error = parsed.error.message;
      return;
    }
    const snap = app.repository.exportSnapshot();
    const today = todayIso();
    plan = validateProposal(parsed.value, snap, today, String(Date.now()));
  }

  async function apply(selected: Set<string>) {
    if (!app.repository || !plan || busy) return;
    busy = true;
    error = '';
    const repo = app.repository;
    const result = await applyApprovedProposal(plan, selected, {
      revision: () => plan!.revision,
      snapshot: () => repo.exportSnapshot(),
      commit: (next) => repo.replaceSnapshot(next),
    });
    busy = false;
    if (!result.ok) {
      error = result.error.message;
      return;
    }
    plan = null;
    pastedJson = '';
    status = 'تغییرات انتخاب‌شده اعمال شدند.';
  }
</script>

<div class="zero-key">
  {#if plan}
    <ProposalChecklist {plan} {busy} onapply={apply} oncancel={() => { plan = null; }} />
  {:else}
    <p class="guide" data-tour="ai-review">دستور رو کپی کن، توی دستیار دلخواهت بفرست و پاسخ رو اینجا بچسبون.</p>
    <div class="step">
      <label class="field">
        <span>۱. درخواستت رو بنویس</span>
        <textarea rows="3" data-tour="ai-request" bind:value={requestText} placeholder="مثلاً: برای امروز ۳ کار زیست و ریاضی بچین"></textarea>
      </label>
      <button type="button" class="btn" onclick={copyPrompt}>ساخت و کپی دستور</button>
      {#if promptOut}
        <textarea readonly dir="auto" rows="4" aria-label="متن دستور آماده کپی" value={promptOut}></textarea>
      {/if}
    </div>

    <div class="step">
      <label class="field">
        <span>۲. پاسخ رو اینجا بچسبون</span>
        <textarea dir="ltr" rows="5" data-tour="ai-paste" bind:value={pastedJson} placeholder="JSON"></textarea>
      </label>
      <button type="button" class="btn primary" onclick={parseInput}>بررسی پیشنهادها</button>
    </div>
  {/if}

  {#if error}<p class="err" role="alert">{error}</p>{/if}
  {#if status}<p class="ok" role="status">{status}</p>{/if}
</div>

<style>
  .zero-key { display: grid; gap: var(--space-3); }
  .guide { margin: 0; font: var(--type-body-s); color: var(--md-on-surface-variant); }
  .step { display: grid; gap: var(--space-2); }
  .field { display: grid; gap: var(--space-1); font: var(--type-label-l); font-weight: 600; color: var(--md-on-surface); }
  textarea {
    inline-size: 100%;
    font: var(--type-body-m);
    padding: 10px 12px;
    border: 1px solid var(--md-outline-variant);
    border-radius: var(--radius-control);
    background: var(--md-surface-container);
    color: var(--md-on-surface);
  }
  .btn { min-block-size: var(--target-min); border: 0; border-radius: var(--radius-control); font: inherit; font-weight: 600; cursor: pointer; background: var(--md-surface-container-high); color: inherit; }
  .btn.primary { background: var(--md-primary); color: var(--md-on-primary); }
  .err { margin: 0; color: var(--md-error); font-size: 0.9rem; }
  .ok { margin: 0; color: var(--md-primary); font-size: 0.9rem; }
</style>
