<script lang="ts">
  import { todayIso } from '../../lib/domain/date/gregorian';
  import { shareOrDownloadBackup } from '../../lib/backup/download';
  import { exportSnapshot, prepareImport, type ImportMode, type ImportPlan } from '../../lib/backup/service';
  import { app } from '../../lib/state/app.svelte';
  import BackupPreviewSheet from './BackupPreviewSheet.svelte';

  let fileInput = $state<HTMLInputElement>();
  let plan = $state.raw<ImportPlan | null>(null);
  let previewOpen = $state(false);
  let busy = $state(false);
  let status = $state('');
  let error = $state('');

  async function handleExport() {
    if (!app.repository || busy) return;
    busy = true;
    status = '';
    error = '';
    try {
      const now = Date.now();
      const blob = exportSnapshot(app.repository.exportSnapshot(), now);
      const outcome = await shareOrDownloadBackup(blob, todayIso(new Date(now)));
      if (outcome === 'shared') status = 'فایل پشتیبان آماده اشتراک شد.';
      else if (outcome === 'downloaded') status = 'فایل پشتیبان ذخیره شد.';
    } catch {
      error = 'تهیه فایل پشتیبان ناموفق بود. دوباره تلاش کن.';
    } finally {
      busy = false;
    }
  }

  async function handleFileChange(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !app.repository) return;
    status = '';
    error = '';
    const result = await prepareImport(file, app.repository.exportSnapshot());
    if (!result.ok) {
      error = result.error.message;
      return;
    }
    plan = result.value;
    previewOpen = true;
  }

  async function handleConfirm(mode: ImportMode) {
    if (!app.repository || !plan || busy) return;
    busy = true;
    error = '';
    try {
      const chosen = mode === 'replace' ? plan.replace : plan.merge;
      await app.repository.replaceSnapshot(chosen.snapshot);
      previewOpen = false;
      plan = null;
      status = mode === 'replace' ? 'داده‌ها جایگزین شدند.' : 'داده‌ها ادغام شدند.';
    } catch {
      error = 'ذخیره نشد. دوباره امتحان کن.';
    } finally {
      busy = false;
    }
  }
</script>

<div class="backup-panel">
  <div class="row">
    <div>
      <p class="title">تهیه نسخه پشتیبان</p>
      <p class="sub">عکس‌ها و کلید دستیار توی فایل نیستن.</p>
    </div>
    <button type="button" class="action" disabled={busy} onclick={handleExport}>ذخیره فایل</button>
  </div>

  <div class="row">
    <div>
      <p class="title">بازیابی از فایل</p>
      <p class="sub">قبل از ذخیره، محتوای فایل رو ببین.</p>
    </div>
    <button type="button" class="action" disabled={busy} onclick={() => fileInput?.click()}>انتخاب فایل</button>
    <input
      bind:this={fileInput}
      type="file"
      accept=".json,application/json"
      hidden
      onchange={handleFileChange}
    />
  </div>

  {#if error && !previewOpen}<p class="err" role="alert">{error}</p>{/if}
  {#if status}<p class="ok" role="status">{status}</p>{/if}
</div>

<BackupPreviewSheet
  open={previewOpen}
  {plan}
  {busy}
  {error}
  onconfirm={handleConfirm}
  onclose={() => { previewOpen = false; error = ''; }}
/>

<style>
  .backup-panel { display: grid; gap: var(--space-3); min-inline-size: 0; max-inline-size: 100%; }
  .row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2); min-inline-size: 0; }
  .title, .sub, .err, .ok { margin: 0; }
  .title { font-weight: 600; font-size: 0.95rem; }
  .sub { font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .err { color: var(--md-error); font-size: 0.9rem; }
  .ok { color: var(--md-primary); font-size: 0.9rem; }
  .action {
    min-block-size: var(--target-min); padding-inline: var(--space-3);
    border: 0; border-radius: var(--radius-control); background: var(--md-surface-container-highest);
    color: inherit; font: inherit; font-weight: 500; cursor: pointer;
  }
</style>
