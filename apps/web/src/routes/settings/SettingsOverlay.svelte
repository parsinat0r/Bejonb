<script lang="ts">
  import { todayIso } from '../../lib/domain/date/gregorian';
  import { notificationStatus, requestNotificationPermission } from '../../lib/services/notifications';
  import { activateUpdate, updateReady } from '../../lib/services/pwa';
  import { presetLabels } from '../../lib/theme/tokens';
  import { app } from '../../lib/state/app.svelte';
  import { toAsciiDigits, toPersianDigits } from '../../lib/domain/text/digits';
  import type { PreferenceChange } from '../../lib/settings/preferences';
  import { effectiveScheme } from '../../lib/settings/theme-runtime.svelte';
  import { OCCASION_CATEGORIES, type OccasionCategory } from '../../lib/domain/date/occasions';
  import InstallHint from '../onboarding/InstallHint.svelte';
  import Onboarding from '../onboarding/Onboarding.svelte';
  import AccentChoice from './AccentChoice.svelte';
  import BackupPanel from './BackupPanel.svelte';
  import OccasionCategories from './OccasionCategories.svelte';
  import ThemeChoice from './ThemeChoice.svelte';

  type Section = 'today' | 'focus' | 'calendar' | 'reminders' | 'appearance' | 'data' | 'about';

  let { ongroups }: {
    ongroups: (trigger: HTMLElement) => void;
  } = $props();

  let open = $state<Section | null>(null);
  let busy = $state(false);
  let error = $state('');
  let goalDraft = $state('');
  let notifState = $state<NotificationPermission | 'unsupported'>(notificationStatus());
  let updating = $state(false);
  let updateDeferred = $state(false);
  let onboardingOpen = $state(false);
  let installOpen = $state(false);
  let aiOpen = $state(false);
  let aiSheet = $state<Promise<typeof import('../ai/AiAssistantSheet.svelte')>>();
  let demoBusy = $state(false);
  let demoActive = $state(app.repository?.isDemoMode() ?? false);

  function openAi() {
    aiSheet ??= import('../ai/AiAssistantSheet.svelte');
    aiOpen = true;
  }

  async function toggleDemo(enabled: boolean) {
    if (!app.repository || demoBusy) return;
    demoBusy = true;
    error = '';
    try {
      await app.repository.setDemoMode(enabled, todayIso(undefined, 'Asia/Tehran'));
      demoActive = app.repository.isDemoMode();
    } catch {
      error = 'تغییر فضای نمونه ناموفق بود.';
    } finally {
      demoBusy = false;
    }
  }

  async function applyUpdate() {
    if (updating || !$updateReady) return;
    updating = true;
    error = '';
    try {
      await app.repository?.flush();
      await activateUpdate();
    } catch {
      error = 'ذخیره نشد. دوباره امتحان کن.';
      updating = false;
    }
  }

  const ambientModes = [
    ['off', 'خاموش'],
    ['rain', 'باران'],
    ['wind', 'باد'],
    ['brown', 'نویز قهوه‌ای'],
    ['white', 'نویز سفید'],
  ] as const;
  const bellStyles = [
    ['chime', 'چایم ملایم'],
    ['bell', 'زنگ کلاسیک'],
    ['ping', 'پینگ شفاف'],
  ] as const;
  const notifLabel = $derived(
    notifState === 'granted' ? 'مجاز'
      : notifState === 'denied' ? 'بسته'
      : notifState === 'default' ? 'هنوز اجازه ندادی'
      : 'در دسترس نیست',
  );

  async function askNotifications() {
    notifState = await requestNotificationPermission();
  }

  const prefs = $derived(app.webPreferences);
  const scheme = $derived(effectiveScheme(prefs.darkMode));
  const modeLabel = $derived(
    prefs.darkMode === 'dark' ? 'تیره' : prefs.darkMode === 'light' ? 'روشن' : 'سیستم',
  );
  const goalSummary = $derived(
    prefs.dailyFocusGoalMinutes > 0
      ? `روزی ${toPersianDigits(prefs.dailyFocusGoalMinutes)} دقیقه`
      : 'بدون هدف',
  );

  function toggle(section: Section) {
    open = open === section ? null : section;
    if (open === 'focus') goalDraft = prefs.dailyFocusGoalMinutes > 0 ? String(prefs.dailyFocusGoalMinutes) : '';
    if (open === 'reminders') notifState = notificationStatus();
  }

  async function saveGoal() {
    const raw = toAsciiDigits(goalDraft).trim();
    if (raw === '') {
      await save({ key: 'dailyFocusGoalMinutes', value: 0 });
      return;
    }
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > 720) {
      error = 'هدف تمرکز باید عدد صحیح بین ۰ تا ۷۲۰ باشه.';
      return;
    }
    await save({ key: 'dailyFocusGoalMinutes', value: n });
  }

  async function toggleOccasion(category: OccasionCategory) {
    const set = new Set(prefs.enabledOccasionCategories);
    if (set.has(category)) set.delete(category);
    else set.add(category);
    await save({ key: 'enabledOccasionCategories', value: OCCASION_CATEGORIES.filter((c) => set.has(c)) });
  }

  async function save(change: PreferenceChange) {
    if (!app.repository || busy) return;
    busy = true;
    error = '';
    try {
      await app.repository.updatePreference(change);
    } catch {
      error = 'ذخیره نشد. دوباره امتحان کن.';
    } finally {
      busy = false;
    }
  }
</script>

<div class="settings-body">
  {#if error}<p class="save-error" role="alert">{error}</p>{/if}

  <section class="group">
    <button
      type="button"
      class="group-head"
      aria-expanded={open === 'today'}
      onclick={() => toggle('today')}
    >
      <span class="title">امروز و برنامه‌ریزی</span>
      <span class="sub">نمایش وظایف، گروه‌ها و جعبه مرور</span>
    </button>
    {#if open === 'today'}
      <div class="group-panel">
        <label class="switch-row">
          <span>
            <span class="title">فقط وظایف ضروری</span>
            <span class="sub">اول فقط وظایف اولویت ۱ رو در «امروز» ببین.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={prefs.floorShieldDefault}
            disabled={busy}
            onchange={(e) => save({ key: 'floorShieldDefault', value: e.currentTarget.checked })}
          />
        </label>

        <fieldset class="seg-group" disabled={busy}>
          <legend>جای دکمه افزودن</legend>
          <p class="sub">انتخاب کن دکمهٔ + کدوم سمت باشه.</p>
          <div class="seg-row">
            <label class={['seg-opt', { active: prefs.fabOnRight }]}>
              <input type="radio" name="fab-side" value="right" checked={prefs.fabOnRight} onchange={() => save({ key: 'fabOnRight', value: true })} />
              <span>راست</span>
            </label>
            <label class={['seg-opt', { active: !prefs.fabOnRight }]}>
              <input type="radio" name="fab-side" value="left" checked={!prefs.fabOnRight} onchange={() => save({ key: 'fabOnRight', value: false })} />
              <span>چپ</span>
            </label>
          </div>
        </fieldset>

        <label class="switch-row">
          <span>
            <span class="title">جعبه مرور</span>
            <span class="sub">کارت‌هات رو در برنامه‌ریز مرور کن.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={prefs.reviewBoxEnabled}
            disabled={busy}
            onchange={(e) => save({ key: 'reviewBoxEnabled', value: e.currentTarget.checked })}
          />
        </label>

        <button type="button" class="row-action" onclick={(e) => ongroups(e.currentTarget)}>
          <span class="title">مدیریت گروه‌ها</span>
          <span class="sub">گروه بساز یا گروه‌هات رو ویرایش کن.</span>
        </button>
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      aria-expanded={open === 'focus'}
      onclick={() => toggle('focus')}
    >
      <span class="title">تمرکز و صدا</span>
      <span class="sub">{goalSummary} · فقط زمان ثبت‌شده حساب می‌شه.</span>
    </button>
    {#if open === 'focus'}
      <div class="group-panel">
        <div class="goal-row">
          <label for="daily-focus-goal">هدف تمرکز روزانه</label>
          <div class="goal-controls">
            <input
              id="daily-focus-goal"
              type="text"
              inputmode="numeric"
              placeholder="۰ تا ۷۲۰ دقیقه"
              bind:value={goalDraft}
              disabled={busy}
            />
            <button type="button" class="seg-opt" disabled={busy} onclick={saveGoal}>ذخیره هدف</button>
            {#if prefs.dailyFocusGoalMinutes > 0}
              <button type="button" class="seg-opt" disabled={busy} onclick={() => { goalDraft = ''; void save({ key: 'dailyFocusGoalMinutes', value: 0 }); }}>برداشتن هدف</button>
            {/if}
          </div>
        </div>

        <fieldset class="seg-group" disabled={busy}>
          <legend>صدای پس‌زمینه</legend>
          <p class="sub">موقع تمرکز این صدا رو پخش کن.</p>
          <div class="seg-row">
            {#each ambientModes as [id, label] (id)}
              <label class={['seg-opt', { active: prefs.ambientNoiseMode === id }]}>
                <input
                  type="radio"
                  name="ambient-noise"
                  value={id}
                  checked={prefs.ambientNoiseMode === id}
                  onchange={() => save({ key: 'ambientNoiseMode', value: id })}
                />
                <span>{label}</span>
              </label>
            {/each}
          </div>
        </fieldset>

        <label class="switch-row">
          <span>
            <span class="title">جلوه‌های صوتی</span>
            <span class="sub">زنگ پایان تمرکز رو بشنو.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={prefs.soundEffectsEnabled}
            disabled={busy}
            onchange={(e) => save({ key: 'soundEffectsEnabled', value: e.currentTarget.checked })}
          />
        </label>

        {#if prefs.soundEffectsEnabled}
          <fieldset class="seg-group" disabled={busy}>
            <legend>زنگ پایان تمرکز</legend>
            <div class="seg-row">
              {#each bellStyles as [id, label] (id)}
                <label class={['seg-opt', { active: prefs.finishBellStyle === id }]}>
                  <input
                    type="radio"
                    name="finish-bell"
                    value={id}
                    checked={prefs.finishBellStyle === id}
                    onchange={() => save({ key: 'finishBellStyle', value: id })}
                  />
                  <span>{label}</span>
                </label>
              {/each}
            </div>
          </fieldset>
        {/if}
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      aria-expanded={open === 'reminders'}
      onclick={() => toggle('reminders')}
    >
      <span class="title">یادآوری و اعلان‌ها</span>
      <span class="sub">یادآوری وقتی بجنب بازه</span>
    </button>
    {#if open === 'reminders'}
      <div class="group-panel">
        <label class="switch-row">
          <span>
            <span class="title">یادآور وظایف امروز</span>
            <span class="sub">وقتی بجنب بازه، وظایف باقی‌مونده رو نشون بده.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={prefs.reminderEnabled}
            disabled={busy}
            onchange={(e) => save({ key: 'reminderEnabled', value: e.currentTarget.checked })}
          />
        </label>
        <div class="notif-row">
          <span>
            <span class="title">اعلان‌ها</span>
            <span class="sub">{notifLabel}</span>
          </span>
          {#if notifState === 'default'}
            <button type="button" class="seg-opt" onclick={askNotifications}>اجازه دادن</button>
          {/if}
        </div>
        {#if notifState === 'denied' || notifState === 'unsupported'}
          <p class="sub">اعلان‌ها در دسترس نیستن. یادآور داخل بجنب کار می‌کنه.</p>
        {/if}
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      aria-expanded={open === 'calendar'}
      onclick={() => toggle('calendar')}
    >
      <span class="title">تقویم و مناسبت‌ها</span>
      <span class="sub">{toPersianDigits(prefs.enabledOccasionCategories.length)} از ۴ دسته · تعطیلی‌ها همیشه مشخصن.</span>
    </button>
    {#if open === 'calendar'}
      <div class="group-panel">
        <OccasionCategories
          selected={prefs.enabledOccasionCategories}
          disabled={busy}
          ontoggle={toggleOccasion}
        />
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      aria-expanded={open === 'appearance'}
      onclick={() => toggle('appearance')}
    >
      <span class="title">ظاهر و حرکت</span>
      <span class="sub">{modeLabel} · {presetLabels[prefs.accentPreset]}</span>
    </button>
    {#if open === 'appearance'}
      <div class="group-panel">
        <ThemeChoice
          value={prefs.darkMode}
          disabled={busy}
          onchange={(value) => save({ key: 'darkMode', value })}
        />

        <AccentChoice
          value={prefs.accentPreset}
          {scheme}
          disabled={busy}
          onchange={(value) => save({ key: 'accentPreset', value })}
        />

        {#if scheme === 'dark'}
          <label class="switch-row">
            <span>
              <span class="title">مشکی خالص</span>
              <span class="sub">پس‌زمینه رو در حالت تیره مشکی کن.</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={prefs.oledBlack}
              disabled={busy}
              onchange={(e) => save({ key: 'oledBlack', value: e.currentTarget.checked })}
            />
          </label>
        {/if}

        <label class="switch-row">
          <span>
            <span class="title">کاهش حرکت</span>
            <span class="sub">حرکت‌های فنری و جشن‌ها رو کمتر کن.</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={prefs.calmMotion}
            disabled={busy}
            onchange={(e) => save({ key: 'calmMotion', value: e.currentTarget.checked })}
          />
        </label>
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      aria-expanded={open === 'data'}
      onclick={() => toggle('data')}
    >
      <span class="title">داده‌ها و حریم خصوصی</span>
      <span class="sub">پشتیبان، بازیابی و دستیار هوش مصنوعی</span>
    </button>
    {#if open === 'data'}
      <div class="group-panel">
        <BackupPanel />
        <button type="button" class="row-action" onclick={openAi}>
          <span class="title">دستیار هوش مصنوعی</span>
          <span class="sub">مسیر بدون کلید یا اتصال مستقیم با کلید شخصی.</span>
        </button>
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      aria-expanded={open === 'about'}
      onclick={() => toggle('about')}
    >
      <span class="title">راهنما و درباره بجنب</span>
      <span class="sub">راه‌اندازی، داده‌های نمونه و به‌روزرسانی</span>
    </button>
    {#if open === 'about'}
      <div class="group-panel">
        <button type="button" class="row-action" onclick={() => { onboardingOpen = true; }}>
          <span class="title">راهنمای استفاده</span>
          <span class="sub">راه‌اندازی بجنب رو دوباره ببین.</span>
        </button>

        <label class="switch-row">
          <span>
            <span class="title">حالت دمو (داده‌های نمونه)</span>
            <span class="sub">{demoActive ? 'فضای نمونه فعاله — تغییراتت در فضای نمونه می‌مونن.' : 'تغییراتت در فضای نمونه می‌مونن.'}</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={demoActive}
            disabled={demoBusy}
            onchange={(e) => toggleDemo(e.currentTarget.checked)}
          />
        </label>

        <button type="button" class="row-action" onclick={() => { installOpen = true; }}>
          <span class="title">افزودن به صفحه اصلی</span>
          <span class="sub">راه نصب بجنب رو ببین.</span>
        </button>

        <div class="notif-row">
          <span>
            <span class="title">به‌روزرسانی بجنب</span>
            <span class="sub">{$updateReady ? 'نسخه جدید آماده‌ست' : 'به‌روزرسانی آماده‌ای نیست'}</span>
          </span>
          {#if $updateReady && !updateDeferred}
            <div class="goal-controls">
              <button type="button" class="seg-opt" disabled={updating} onclick={applyUpdate}>
                {updating ? 'در حال ذخیره‌سازی…' : 'تازه‌سازی'}
              </button>
              <button type="button" class="seg-opt" disabled={updating} onclick={() => { updateDeferred = true; }}>بعداً</button>
            </div>
          {/if}
        </div>
      </div>
    {/if}
  </section>
</div>

<Onboarding
  open={onboardingOpen}
  oncreate={() => { onboardingOpen = false; }}
  ondemo={() => { onboardingOpen = false; void toggleDemo(true); }}
  onskip={() => { onboardingOpen = false; }}
/>
<InstallHint open={installOpen} onclose={() => { installOpen = false; }} />
{#if aiSheet}
  {#await aiSheet then mod}
    <mod.default open={aiOpen} onclose={() => { aiOpen = false; }} />
  {/await}
{/if}

<style>
  .settings-body { display: grid; gap: var(--space-2); padding-block: var(--space-3); }
  .save-error { margin: 0; padding: var(--space-2) var(--space-3); border-radius: var(--radius-control); background: var(--md-error-container); color: var(--md-on-error-container); }
  .group { background: var(--md-surface-container-low); border-radius: var(--radius-card); overflow: hidden; }
  .group-head, .row-action {
    inline-size: 100%; display: grid; gap: 0.15rem; text-align: start;
    min-block-size: var(--target-min); padding: var(--space-3) var(--space-4);
    border: 0; background: transparent; color: inherit; cursor: pointer;
  }
  .group-panel { display: grid; gap: var(--space-3); padding: 0 var(--space-4) var(--space-4); }
  .title { font-weight: 600; font-size: 0.98rem; }
  .sub { font-size: 0.85rem; color: var(--md-on-surface-variant); }
  .switch-row, .notif-row {
    display: flex; align-items: center; justify-content: space-between; gap: var(--space-3);
    min-block-size: var(--target-min); cursor: pointer;
  }
  .switch-row > span, .notif-row > span { display: grid; gap: 0.1rem; }
  .switch-row input { inline-size: 20px; block-size: 20px; accent-color: var(--md-primary); flex: none; }
  .seg-group { border: 0; padding: 0; margin: 0; display: grid; gap: var(--space-1); }
  .seg-group legend { font-weight: 600; font-size: 0.95rem; }
  .seg-row, .goal-controls { display: flex; flex-wrap: wrap; gap: var(--space-2); }
  .seg-opt {
    display: inline-flex; align-items: center; justify-content: center; gap: 0.35rem;
    min-block-size: var(--target-min); padding-inline: var(--space-3);
    border: 0; border-radius: var(--radius-control); background: var(--md-surface-container-high);
    color: inherit; font: inherit; font-weight: 500; cursor: pointer;
  }
  .seg-opt.active { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .goal-row { display: grid; gap: var(--space-1); }
  .goal-row label { font-weight: 600; font-size: 0.95rem; }
  .goal-row input { flex: 1 1 8rem; min-block-size: var(--target-min); padding-inline: var(--space-2); font: inherit; }
</style>
