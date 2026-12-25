<script lang="ts">
  import { onDestroy } from 'svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import { applyApprovedProposal } from '../../lib/ai/apply-proposal';
  import { generateProposal } from '../../lib/ai/byok';
  import { readApiKey } from '../../lib/ai/key-store';
  import { buildAutonomousPrompt, buildCompactContext } from '../../lib/ai/prompt';
  import { AI_PROVIDERS, type AiProviderConfig, DEFAULT_AI_CONFIG } from '../../lib/ai/providers';
  import type { ProposalPlan } from '../../lib/ai/types';
  import { validateProposal } from '../../lib/ai/validate-proposal';
  import { openDatabase, readAiConfig } from '../../lib/data/db';
  import { todayIso } from '../../lib/domain/date/gregorian';
  import { app } from '../../lib/state/app.svelte';
  import ByokSettings from './ByokSettings.svelte';
  import ProposalChecklist from './ProposalChecklist.svelte';
  import ZeroKeyPanel from './ZeroKeyPanel.svelte';

  let { open, onclose }: { open: boolean; onclose: () => void } = $props();

  type Tab = 'zero-key' | 'direct' | 'settings';
  let tab = $state<Tab>('zero-key');
  let config = $state<AiProviderConfig>({ ...DEFAULT_AI_CONFIG });
  let keyPresent = $state(false);
  let requestText = $state('');
  let plan = $state.raw<ProposalPlan | null>(null);
  let loading = $state(false);
  let busy = $state(false);
  let status = $state('');
  let error = $state('');
  let corsBlocked = $state(false);
  let abortController: AbortController | null = null;
  let seq = 0;

  async function refreshConfig() {
    try {
      const db = await openDatabase(indexedDB);
      try {
        config = await readAiConfig(db);
      } finally {
        db.close();
      }
      keyPresent = (await readApiKey(indexedDB)) !== null;
    } catch {
      keyPresent = false;
    }
  }

  $effect(() => {
    if (open) {
      void refreshConfig();
    } else {
      cancelRequest();
    }
  });

  onDestroy(() => {
    cancelRequest();
  });

  function cancelRequest() {
    seq += 1;
    abortController?.abort();
    abortController = null;
    loading = false;
  }

  function switchTab(next: Tab) {
    if (tab !== next) cancelRequest();
    error = '';
    corsBlocked = false;
    status = '';
    tab = next;
  }

  async function sendDirect() {
    if (!app.repository || loading) return;
    error = '';
    status = '';
    corsBlocked = false;
    const key = await readApiKey(indexedDB);
    if (!key) {
      error = 'اول توی بخش تنظیمات، کلید API رو ثبت کن یا از مسیر بدون کلید استفاده کن.';
      return;
    }
    const snap = app.repository.exportSnapshot();
    const today = todayIso(undefined, 'Asia/Tehran');
    const prompt = buildAutonomousPrompt(requestText, buildCompactContext(snap, today));

    const mySeq = ++seq;
    abortController = new AbortController();
    loading = true;
    const res = await generateProposal({ ...config }, key, prompt, { signal: abortController.signal });
    if (mySeq !== seq) return;
    loading = false;
    abortController = null;

    if (!res.ok) {
      corsBlocked = res.error.code === 'CORS_OR_NETWORK';
      error = res.error.message;
      return;
    }
    plan = validateProposal(res.value, snap, today, String(Date.now()));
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
    status = 'تغییرات انتخاب‌شده اعمال شدند.';
  }
</script>

<Sheet {open} title="دستیار هوش مصنوعی" {onclose}>
  <div class="ai-sheet">
    <nav class="tabs" aria-label="حالت دستیار">
      <button type="button" class={['tab', { active: tab === 'zero-key' }]} onclick={() => switchTab('zero-key')}>بدون کلید</button>
      <button type="button" class={['tab', { active: tab === 'direct' }]} onclick={() => switchTab('direct')}>اتصال مستقیم</button>
      <button type="button" class={['tab', { active: tab === 'settings' }]} onclick={() => switchTab('settings')}>تنظیمات کلید</button>
    </nav>

    {#if tab === 'zero-key'}
      <ZeroKeyPanel />
    {:else if tab === 'settings'}
      <ByokSettings
        onconfigchange={(next) => { cancelRequest(); config = next; }}
        onkeychange={(present) => { keyPresent = present; }}
      />
    {:else if plan}
      <ProposalChecklist {plan} {busy} onapply={apply} oncancel={() => { plan = null; }} />
    {:else}
      <p class="provider-meta">
        {AI_PROVIDERS[config.provider].labelFa} · <span dir="ltr">{config.modelId}</span>
        {#if !keyPresent} — کلیدی ثبت نشده{/if}
      </p>
      <label class="field">
        <span>درخواست به دستیار</span>
        <textarea rows="3" bind:value={requestText} placeholder="مثلاً: برای امروز ۳ کار زیست و ریاضی بچین"></textarea>
      </label>
      <div class="actions">
        {#if loading}
          <button type="button" class="btn" onclick={cancelRequest}>لغو درخواست</button>
        {:else}
          <button type="button" class="btn primary" onclick={sendDirect}>دریافت پیشنهاد</button>
        {/if}
      </div>
      {#if error}
        <div class="err-box" role="alert">
          <p>{error}</p>
          {#if corsBlocked || !keyPresent}
            <button type="button" class="btn" onclick={() => switchTab('zero-key')}>رفتن به مسیر بدون کلید</button>
          {/if}
        </div>
      {/if}
      {#if status}<p class="ok" role="status">{status}</p>{/if}
    {/if}
  </div>
</Sheet>

<style>
  .ai-sheet { display: grid; gap: var(--space-3); padding-block: var(--space-2); }
  .tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-1); }
  .tab {
    min-block-size: var(--target-min); border: 0; border-radius: var(--radius-control);
    font: inherit; font-weight: 600; font-size: 0.88rem; cursor: pointer;
    background: var(--md-surface-container-high); color: inherit;
  }
  .tab.active { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .provider-meta { margin: 0; font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .field { display: grid; gap: var(--space-1); font-size: 0.9rem; font-weight: 500; }
  textarea { inline-size: 100%; font: inherit; padding: var(--space-2); border-radius: var(--radius-control); }
  .actions { display: flex; gap: var(--space-2); }
  .btn { flex: 1; min-block-size: var(--target-min); border: 0; border-radius: var(--radius-control); font: inherit; font-weight: 600; cursor: pointer; background: var(--md-surface-container-high); color: inherit; }
  .btn.primary { background: var(--md-primary); color: var(--md-on-primary); }
  .err-box { display: grid; gap: var(--space-2); padding: var(--space-2) var(--space-3); border-radius: var(--radius-control); background: var(--md-error-container); color: var(--md-on-error-container); }
  .err-box p { margin: 0; font-size: 0.9rem; }
  .ok { margin: 0; color: var(--md-primary); font-size: 0.9rem; }
</style>
