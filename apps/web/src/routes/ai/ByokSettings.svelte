<script lang="ts">
  import { onDestroy } from 'svelte';
  import { testConnection } from '../../lib/ai/byok';
  import { clearApiKey, hasApiKey, readApiKey, saveApiKey } from '../../lib/ai/key-store';
  import {
    AI_PROVIDERS,
    type AiProviderConfig,
    type AiProviderType,
    DEFAULT_AI_CONFIG,
    validateCustomBaseUrl,
  } from '../../lib/ai/providers';
  import { openDatabase, readAiConfig, writeAiConfig } from '../../lib/data/db';

  let {
    onconfigchange,
    onkeychange,
  }: {
    onconfigchange?: (config: AiProviderConfig) => void;
    onkeychange?: (present: boolean) => void;
  } = $props();

  let config = $state<AiProviderConfig>({ ...DEFAULT_AI_CONFIG });
  let keyDraft = $state('');
  let reveal = $state(false);
  let keySaved = $state(false);
  let confirmClear = $state(false);
  let busy = $state(false);
  let testing = $state(false);
  let status = $state('');
  let error = $state('');
  let abortController: AbortController | null = null;
  let seq = 0;

  const providerEntries = Object.entries(AI_PROVIDERS) as Array<[AiProviderType, { labelFa: string; defaultModel: string }]>;

  async function load() {
    try {
      const db = await openDatabase(indexedDB);
      try {
        config = await readAiConfig(db);
      } finally {
        db.close();
      }
      keySaved = await hasApiKey(indexedDB);
      onconfigchange?.(config);
      onkeychange?.(keySaved);
    } catch {
      error = 'خواندن تنظیمات دستیار انجام نشد.';
    }
  }

  $effect(() => {
    void load();
  });

  onDestroy(() => {
    abortController?.abort();
  });

  function cancelInFlight() {
    seq += 1;
    abortController?.abort();
    abortController = null;
    testing = false;
  }

  function changeProvider(next: AiProviderType) {
    cancelInFlight();
    error = '';
    status = '';
    config = {
      ...config,
      provider: next,
      modelId: AI_PROVIDERS[next].defaultModel,
    };
  }

  async function persistConfig() {
    if (config.provider === 'CUSTOM_OPENAI') {
      const checked = validateCustomBaseUrl(config.customBaseUrl);
      if (!checked.ok) {
        error = checked.message;
        return;
      }
      config = { ...config, customBaseUrl: checked.value };
    }
    busy = true;
    error = '';
    status = '';
    try {
      const db = await openDatabase(indexedDB);
      try {
        await writeAiConfig(db, { ...config });
      } finally {
        db.close();
      }
      onconfigchange?.({ ...config });
      status = 'تنظیمات سرویس ذخیره شد.';
    } catch {
      error = 'تنظیمات ذخیره نشد.';
    } finally {
      busy = false;
    }
  }

  async function persistKey() {
    busy = true;
    error = '';
    status = '';
    try {
      await saveApiKey(indexedDB, keyDraft);
      keyDraft = '';
      reveal = false;
      keySaved = await hasApiKey(indexedDB);
      onkeychange?.(keySaved);
      status = keySaved ? 'کلید فقط روی همین دستگاه ذخیره شد.' : 'کلید حذف شد.';
    } catch {
      error = 'کلید ذخیره نشد.';
    } finally {
      busy = false;
    }
  }

  async function removeKey() {
    busy = true;
    error = '';
    status = '';
    try {
      await clearApiKey(indexedDB);
      keySaved = false;
      confirmClear = false;
      onkeychange?.(false);
      status = 'کلید از این دستگاه حذف شد.';
    } catch {
      error = 'حذف کلید انجام نشد.';
    } finally {
      busy = false;
    }
  }

  async function runTest() {
    if (testing) return;
    error = '';
    status = '';
    const activeKey = keyDraft.trim() || (await readApiKey(indexedDB)) || '';
    if (!activeKey) {
      error = 'اول کلید API رو وارد کن.';
      return;
    }
    const mySeq = ++seq;
    abortController = new AbortController();
    testing = true;
    const res = await testConnection({ ...config }, activeKey, { signal: abortController.signal });
    if (mySeq !== seq) return;
    testing = false;
    abortController = null;
    if (!res.ok) {
      error = res.error.message;
      return;
    }
    status = res.value;
  }
</script>

<div class="byok-settings">
  <p class="note">کلید API فقط توی پایگاه‌داده جداگانه همین مرورگر نگه داشته می‌شه و هیچ‌وقت توی بکاپ یا داده‌های کارهات نمی‌ره. رمزگذاری سخت‌افزاری نداره؛ از کلید با دسترسی محدود استفاده کن.</p>

  <label class="field">
    <span>سرویس‌دهنده</span>
    <select value={config.provider} onchange={(e) => changeProvider(e.currentTarget.value as AiProviderType)}>
      {#each providerEntries as [id, meta] (id)}
        <option value={id}>{meta.labelFa}</option>
      {/each}
    </select>
  </label>

  <label class="field">
    <span>مدل</span>
    <input type="text" dir="ltr" bind:value={config.modelId} placeholder={AI_PROVIDERS[config.provider].defaultModel} />
  </label>

  {#if config.provider === 'CUSTOM_OPENAI'}
    <label class="field">
      <span>آدرس HTTPS پایه</span>
      <input type="url" dir="ltr" bind:value={config.customBaseUrl} placeholder="https://example.com/v1" />
    </label>
  {/if}

  <button type="button" class="btn" disabled={busy} onclick={persistConfig}>ذخیره تنظیمات سرویس</button>

  <div class="field">
    <label for="byok-key-input">کلید API ({keySaved ? 'ذخیره‌شده' : 'ثبت نشده'})</label>
    <div class="key-row">
      <input
        id="byok-key-input"
        type={reveal ? 'text' : 'password'}
        autocomplete="off"
        spellcheck="false"
        dir="ltr"
        bind:value={keyDraft}
        placeholder="کلید جدید را وارد کن"
      />
      <button type="button" class="btn small" onclick={() => { reveal = !reveal; }}>
        {reveal ? 'مخفی' : 'نمایش'}
      </button>
    </div>
  </div>

  <div class="actions">
    <button type="button" class="btn primary" disabled={busy || !keyDraft.trim()} onclick={persistKey}>ذخیره کلید</button>
    {#if testing}
      <button type="button" class="btn" onclick={cancelInFlight}>لغو تست</button>
    {:else}
      <button type="button" class="btn" disabled={busy} onclick={runTest}>تست اتصال</button>
    {/if}
  </div>

  {#if keySaved}
    {#if confirmClear}
      <div class="actions">
        <button type="button" class="btn danger" disabled={busy} onclick={removeKey}>بله، کلید رو حذف کن</button>
        <button type="button" class="btn" onclick={() => { confirmClear = false; }}>انصراف</button>
      </div>
    {:else}
      <button type="button" class="btn" onclick={() => { confirmClear = true; }}>حذف کلید ذخیره‌شده</button>
    {/if}
  {/if}

  {#if error}<p class="err" role="alert">{error}</p>{/if}
  {#if status}<p class="ok" role="status">{status}</p>{/if}
</div>

<style>
  .byok-settings { display: grid; gap: var(--space-3); }
  .note { margin: 0; font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .field { display: grid; gap: var(--space-1); font-size: 0.9rem; font-weight: 500; }
  input, select { inline-size: 100%; min-block-size: var(--target-min); padding-inline: var(--space-2); font: inherit; border-radius: var(--radius-control); }
  .key-row, .actions { display: flex; gap: var(--space-2); }
  .btn { flex: 1; min-block-size: var(--target-min); border: 0; border-radius: var(--radius-control); font: inherit; font-weight: 600; cursor: pointer; background: var(--md-surface-container-high); color: inherit; }
  .btn.small { flex: 0 0 auto; padding-inline: var(--space-3); }
  .btn.primary { background: var(--md-primary); color: var(--md-on-primary); }
  .btn.danger { background: var(--md-error-container); color: var(--md-on-error-container); }
  .err { margin: 0; color: var(--md-error); font-size: 0.9rem; }
  .ok { margin: 0; color: var(--md-primary); font-size: 0.9rem; }
</style>
