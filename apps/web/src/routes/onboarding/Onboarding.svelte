<script lang="ts">
  import { untrack } from 'svelte';
  import { toPersianDigits } from '../../lib/domain/text/digits';
  import { app } from '../../lib/state/app.svelte';
  import { effectiveScheme } from '../../lib/settings/theme-runtime.svelte';
  import type { PreferenceChange } from '../../lib/settings/preferences';
  import Sheet from '../../lib/ui/Sheet.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import AccentChoice from '../settings/AccentChoice.svelte';
  import ThemeChoice from '../settings/ThemeChoice.svelte';

  let {
    open,
    initialPage = 0,
    replay = false,
    onpagechange,
    oncreate,
    ondemo,
    onskip,
  }: {
    open: boolean;
    initialPage?: number;
    replay?: boolean;
    onpagechange?: (page: number) => void;
    oncreate: () => void;
    ondemo: () => void;
    onskip: () => void;
  } = $props();

  let page = $state(untrack(() => Math.max(0, Math.min(3, initialPage))));
  let prefError = $state('');
  let saving = $state(false);

  $effect(() => {
    if (open) {
      page = Math.max(0, Math.min(3, initialPage));
      prefError = '';
    }
  });

  const titles = [
    'به بجنب خوش اومدی',
    'ظاهر بجنب رو انتخاب کن',
    'کدوم ابزارها به کارت میاد؟',
    'همه‌چیز آماده‌ست',
  ] as const;

  function go(next: number) {
    const clamped = Math.max(0, Math.min(3, next));
    page = clamped;
    onpagechange?.(clamped);
  }

  async function savePref(change: PreferenceChange) {
    const repo = app.repository;
    if (!repo || saving) return;
    prefError = '';
    saving = true;
    try {
      await repo.updatePreference(change);
    } catch {
      prefError = 'ذخیره نشد. دوباره تلاش کن.';
    } finally {
      saving = false;
    }
  }
</script>

<Sheet {open} title={titles[page] ?? titles[0]} onclose={onskip}>
  <div class="onboarding">
    <div class="top">
      <div class="brand-step">
        <img src="/icons/logo-64.webp" alt="" width="24" height="24" />
        <span class="step tabular-fa">مرحلهٔ {toPersianDigits(page + 1)} از ۴</span>
      </div>
      <div class="dots" aria-hidden="true">
        {#each [0, 1, 2, 3] as idx (idx)}
          <span class={['dot', { active: idx === page }]}></span>
        {/each}
      </div>
      <button type="button" class="ghost" onclick={onskip}>رد کردن</button>
    </div>

    <div class="ob-body">
      {#if page === 0}
        <p class="lead">کارهات رو مرتب کن و برای چیزی که برات مهمه وقت بذار. برنامه‌ت همین‌جا روی دستگاهت می‌مونه و آفلاین هم کار می‌کنه.</p>
        <ul class="feature-list">
          <li>
            <span class="f-icon" aria-hidden="true"><Icon name="edit" size={20} /></span>
            <div>
              <strong>سریع بنویس</strong>
              <span>بنویس «مرور گزارش فردا ساعت ۷» تا تاریخ و ساعتش پیشنهاد بشه.</span>
            </div>
          </li>
          <li>
            <span class="f-icon" aria-hidden="true"><Icon name="calendar" size={20} /></span>
            <div>
              <strong>سه تقویم کنار هم</strong>
              <span>تاریخ شمسی، میلادی و قمری رو یک‌جا ببین.</span>
            </div>
          </li>
          <li>
            <span class="f-icon" aria-hidden="true"><Icon name="timer" size={20} /></span>
            <div>
              <strong>وقت تمرکز</strong>
              <span>برای یک وظیفه زمان بگیر یا با پومودورو پیش برو.</span>
            </div>
          </li>
        </ul>
      {:else if page === 1}
        <p class="lead">همین‌جا نتیجه رو ببین. بعداً هم می‌تونی از تنظیمات عوضش کنی.</p>
        <div class="pref-card">
          <ThemeChoice
            value={app.webPreferences.darkMode}
            onchange={(mode) => void savePref({ key: 'darkMode', value: mode })}
          />
          <AccentChoice
            value={app.webPreferences.accentPreset}
            scheme={effectiveScheme(app.webPreferences.darkMode)}
            onchange={(palette) => void savePref({ key: 'accentPreset', value: palette })}
          />
        </div>
      {:else if page === 2}
        <p class="lead">همه‌شون اختیاری‌ان. هر وقت خواستی از تنظیمات روشنشون کن.</p>
        <div class="tool-list">
          <label class="tool-row">
            <span class="f-icon" aria-hidden="true"><Icon name="bell" size={20} /></span>
            <span class="tool-copy">
              <strong>یادآور امروز</strong>
              <span>وقتی بجنب بازه، وظایف باقی‌مونده رو یادت می‌اندازه.</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              class="switch"
              checked={app.webPreferences.reminderEnabled}
              disabled={saving}
              onchange={(e) => void savePref({ key: 'reminderEnabled', value: (e.currentTarget as HTMLInputElement).checked })}
            />
          </label>
          <label class="tool-row">
            <span class="f-icon" aria-hidden="true"><Icon name="book" size={20} /></span>
            <span class="tool-copy">
              <strong>جعبهٔ مرور</strong>
              <span>سؤال و جواب بساز تا سر وقت مرورشون کنی.</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              class="switch"
              checked={app.webPreferences.reviewBoxEnabled}
              disabled={saving}
              onchange={(e) => void savePref({ key: 'reviewBoxEnabled', value: (e.currentTarget as HTMLInputElement).checked })}
            />
          </label>
          <div class="tool-row info-row">
            <span class="f-icon" aria-hidden="true"><Icon name="calendar-today" size={20} /></span>
            <span class="tool-copy">
              <strong>تقویم گوشی</strong>
              <span>از تنظیمات می‌تونی وظایف یک روز رو به تقویم گوشی‌ت اضافه کنی.</span>
            </span>
          </div>
        </div>
      {:else}
        <p class="lead">دوست داری چطور شروع کنی؟</p>
        <div class="choices">
          <button type="button" class="choice primary" onclick={oncreate}>
            <strong>{replay ? 'افزودن وظیفه' : 'ساخت اولین وظیفه'}</strong>
            <span>فقط یه عنوان کافیه.</span>
          </button>
          <button type="button" class="choice" onclick={ondemo}>
            <strong>دیدن برنامهٔ نمونه</strong>
            <span>هر تغییری بدی فقط توی نمونه می‌مونه.</span>
          </button>
          <button type="button" class="ghost quiet-exit" onclick={onskip}>
            {replay ? 'برگشت به برنامه‌م' : 'ورود با برنامهٔ خالی'}
          </button>
        </div>
      {/if}

      {#if prefError}
        <p class="ob-error" role="alert">{prefError}</p>
      {/if}
    </div>

    <div class="nav">
      {#if page > 0}
        <button type="button" class="btn" onclick={() => go(page - 1)}>قبلی</button>
      {/if}
      {#if page === 0}
        <button type="button" class="ghost" onclick={oncreate}>{replay ? 'افزودن وظیفه' : 'ساخت اولین وظیفه'}</button>
        <button type="button" class="btn primary" onclick={() => go(1)}>شروع کنیم</button>
      {:else if page < 3}
        <button type="button" class="btn primary" onclick={() => go(page + 1)}>مرحلهٔ بعد</button>
      {/if}
    </div>
  </div>
</Sheet>

<style>
  .onboarding { display: grid; gap: 14px; }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .brand-step { display: flex; align-items: center; gap: 8px; }
  .step { font: var(--type-label-m); color: var(--md-on-surface-variant); }
  .dots { display: flex; align-items: center; gap: 6px; }
  .dot { inline-size: 6px; block-size: 6px; border-radius: 50%; background: var(--md-outline-variant); }
  .dot.active { inline-size: 18px; border-radius: 999px; background: var(--md-primary); }
  .ob-body { display: grid; gap: 12px; }
  .lead { margin: 0; font: var(--type-body-m); color: var(--md-on-surface-variant); line-height: 1.65; }
  .feature-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
  .feature-list li, .tool-row {
    display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; align-items: center; gap: 12px;
    padding: 12px; border-radius: 6px; background: var(--md-surface-container-high);
  }
  .feature-list li { grid-template-columns: 40px minmax(0, 1fr); }
  .feature-list li:first-child, .tool-row:first-child { border-start-start-radius: 20px; border-start-end-radius: 20px; }
  .feature-list li:last-child, .tool-row:last-child { border-end-start-radius: 20px; border-end-end-radius: 20px; }
  .f-icon {
    inline-size: 40px; block-size: 40px; display: grid; place-items: center;
    border-radius: 13px; background: var(--md-primary-container); color: var(--md-on-primary-container);
  }
  .feature-list div, .tool-copy { display: grid; gap: 2px; min-inline-size: 0; }
  .feature-list strong, .tool-copy strong { font: var(--type-title-s); color: var(--md-on-surface); }
  .feature-list span, .tool-copy span { font: var(--type-body-s); color: var(--md-on-surface-variant); }
  .tool-list { display: grid; gap: 2px; }
  .tool-row.info-row { grid-template-columns: 40px minmax(0, 1fr); }
  .pref-card { display: grid; gap: 10px; }
  .choices { display: grid; gap: 8px; }
  .choice {
    display: grid; gap: 2px; text-align: start; min-block-size: 56px; padding: 12px 16px;
    border: 0; border-radius: 18px; background: var(--md-surface-container-high); color: var(--md-on-surface);
    font: inherit; cursor: pointer;
  }
  .choice.primary { background: var(--md-primary); color: var(--md-on-primary); }
  .choice span { font: var(--type-body-s); opacity: 0.86; }
  .quiet-exit { justify-self: center; }
  .ob-error { margin: 0; font: var(--type-body-s); color: var(--md-error); text-align: center; }
  .nav { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .btn, .ghost {
    min-block-size: var(--target-min); padding-inline: 16px;
    border: 0; border-radius: 999px; font: var(--type-label-l); font-weight: 700; cursor: pointer;
    background: var(--md-surface-container-high); color: var(--md-on-surface);
  }
  .btn.primary { background: var(--md-primary); color: var(--md-on-primary); margin-inline-start: auto; }
  .ghost { background: transparent; color: var(--md-primary); }
</style>
