<script lang="ts">
  import { tick } from 'svelte';
  import { todayIso } from '../../lib/domain/date/gregorian';
  import { notificationStatus, requestNotificationPermission } from '../../lib/services/notifications';
  import { activateUpdate, updateReady } from '../../lib/services/pwa';
  import { presetLabels } from '../../lib/theme/tokens';
  import { app } from '../../lib/state/app.svelte';
  import { toAsciiDigits, toPersianDigits } from '../../lib/domain/text/digits';
  import type { PreferenceChange } from '../../lib/settings/preferences';
  import { effectiveScheme } from '../../lib/settings/theme-runtime.svelte';
  import { OCCASION_CATEGORIES, type OccasionCategory } from '../../lib/domain/date/occasions';
  import type { CalendarSystem } from '../../lib/domain/date/month-model';
  import { calendarView } from '../../lib/state/calendar-view.svelte';
  import Icon from '../../lib/ui/Icon.svelte';
  import { readInstallState, writeInstallState, type InstallState } from '../../lib/data/guidance';
  import { closeOverlay, pushTab } from '../../lib/state/navigation.svelte';
  import { canOfferInstallGuide, hasInstallConfirmation, isStandaloneWindow, watchInstallWindow } from '../../lib/services/install-prompt';
  import Onboarding from '../onboarding/Onboarding.svelte';
  import AccentChoice from './AccentChoice.svelte';
  import BackupPanel from './BackupPanel.svelte';
  import OccasionCategories from './OccasionCategories.svelte';
  import ThemeChoice from './ThemeChoice.svelte';

  type Section = 'today' | 'focus' | 'calendar' | 'reminders' | 'appearance' | 'data' | 'about';

  let { ongroups, ongoals, onai, onadd }: {
    ongroups: (trigger: HTMLElement) => void;
    ongoals: (trigger: HTMLElement) => void;
    onai?: (trigger?: HTMLElement) => void;
    onadd?: () => void;
  } = $props();

  let open = $state<Section | null>(null);
  let busy = $state(false);
  let error = $state('');
  let goalDraft = $state('');
  let notifState = $state<NotificationPermission | 'unsupported'>(notificationStatus());
  let updating = $state(false);
  let updateDeferred = $state(false);
  let onboardingOpen = $state(false);
  let tourPickerOpen = $state(false);
  let tourPicker = $state<Promise<typeof import('../onboarding/TourPicker.svelte')>>();
  let installOpen = $state(false);
  let installHint = $state<Promise<typeof import('../onboarding/InstallHint.svelte')>>();
  let syncOpen = $state(false);
  let syncTrigger = $state<HTMLElement | null>(null);
  let syncSheet = $state<Promise<typeof import('../calendar/CalendarSyncSheet.svelte')>>();
  let calSysNote = $state('');

  const calendarSystems = [
    ['jalali', 'شمسی'],
    ['gregorian', 'میلادی'],
    ['hijri', 'قمری'],
  ] as const;

  async function pickCalendarSystem(next: CalendarSystem) {
    calSysNote = '';
    const ok = await calendarView.setSystem(next);
    if (!ok) calSysNote = 'این انتخاب فقط تا وقتی برنامه بازه می‌مونه.';
  }
  let installState = $state<InstallState | null>(null);
  let browserInstall = $state(canOfferInstallGuide());
  let installedWindow = $state(isStandaloneWindow());

  async function refreshInstallState() {
    installState = await readInstallState();
  }

  $effect(() => watchInstallWindow(() => {
    browserInstall = canOfferInstallGuide();
    installedWindow = isStandaloneWindow() || hasInstallConfirmation();
    void refreshInstallState();
  }));

  async function resetInstallDecision() {
    await writeInstallState({ version: 1, installed: false, suppressed: false, lastShownAt: null, nextEligibleDate: null });
    await refreshInstallState();
  }

  let demoBusy = $state(false);
  let demoActive = $state(app.repository?.isDemoMode() ?? false);
  let emblemTurns = $state(0);

  function openAi(trigger?: HTMLElement) {
    onai?.(trigger);
  }

  async function toggleDemo(enabled: boolean) {
    if (!app.repository || demoBusy) return;
    demoBusy = true;
    error = '';
    try {
      await app.repository.setDemoMode(enabled, todayIso());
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

  async function toggle(section: Section, head?: HTMLElement) {
    open = open === section ? null : section;
    if (open === 'focus') goalDraft = prefs.dailyFocusGoalMinutes > 0 ? String(prefs.dailyFocusGoalMinutes) : '';
    if (open === 'reminders') notifState = notificationStatus();
    if (open === 'calendar') void calendarView.hydrateSystem();
    if (open && head) {
      await tick();
      const port = head.closest('.shell-overlay');
      if (port) {
        const portRect = port.getBoundingClientRect();
        const headRect = head.getBoundingClientRect();
        const topGap = headRect.top - portRect.top;
        if (topGap < 8 || headRect.bottom > portRect.bottom - 8) {
          port.scrollTop = Math.max(0, port.scrollTop + topGap - 8);
        }
      }
      head.focus({ preventScroll: true });
    }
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
  <header class="settings-hero">
    <div class="hero-copy">
      <h2>تنظیمات</h2>
      <p>بجنب رو دقیقاً به سبک خودت تنظیم کن.</p>
    </div>
    <button
      type="button"
      class="hero-emblem"
      aria-label="چرخش نشان تنظیمات"
      onclick={() => { emblemTurns += 1; }}
    >
      <span class="emblem-shape" style:transform={`rotate(${emblemTurns * 72}deg)`} aria-hidden="true"></span>
      <span class="emblem-glyph" aria-hidden="true"><Icon name="tune" size={32} /></span>
    </button>
  </header>

  {#if error}<p class="save-error" role="alert">{error}</p>{/if}

  <section class="group">
    <button
      type="button"
      class="group-head"
      data-tour="set-today"
      aria-expanded={open === 'today'}
      onclick={(e) => void toggle('today', e.currentTarget)}
    >
      <span class="badge p"><Icon name="today" size={20} /></span>
      <span class="copy">
        <span class="title">امروز و برنامه‌ریزی</span>
        <span class="sub">نمایش وظایف، گروه‌ها و جعبه مرور</span>
      </span>
      <Icon name={open === 'today' ? 'expand-less' : 'expand-more'} size={20} class="trail" />
    </button>
    {#if open === 'today'}
      <div class="group-panel">
        <label class="switch-row joined-item">
          <span class="badge p"><Icon name="shield" size={20} /></span>
          <span class="copy">
            <span class="title">فقط وظایف ضروری</span>
            <span class="sub">اول فقط وظایف اولویت ۱ رو در «امروز» ببین.</span>
          </span>
          <input
            class="m3-switch"
            type="checkbox"
            role="switch"
            checked={prefs.floorShieldDefault}
            disabled={busy}
            onchange={(e) => save({ key: 'floorShieldDefault', value: e.currentTarget.checked })}
          />
        </label>

        <fieldset class="seg-group joined-item" disabled={busy}>
          <legend>
            <span class="badge s"><Icon name="swap-horiz" size={20} /></span>
            <span>جای دکمه افزودن</span>
          </legend>
          <p class="sub">انتخاب کن دکمهٔ + کدوم سمت باشه.</p>
          <div class="seg-row joined-strip">
            <label class={['seg-opt', { active: prefs.fabOnRight }]}>
              <input class="sr-only" type="radio" name="fab-side" value="right" checked={prefs.fabOnRight} onchange={() => save({ key: 'fabOnRight', value: true })} />
              {#if prefs.fabOnRight}<Icon name="check" size={16} />{/if}
              <span>راست</span>
            </label>
            <label class={['seg-opt', { active: !prefs.fabOnRight }]}>
              <input class="sr-only" type="radio" name="fab-side" value="left" checked={!prefs.fabOnRight} onchange={() => save({ key: 'fabOnRight', value: false })} />
              {#if !prefs.fabOnRight}<Icon name="check" size={16} />{/if}
              <span>چپ</span>
            </label>
          </div>
        </fieldset>

        <label class="switch-row joined-item">
          <span class="badge p"><Icon name="repeat" size={20} /></span>
          <span class="copy">
            <span class="title">جعبه مرور</span>
            <span class="sub">کارت‌هات رو در برنامه‌ریز مرور کن.</span>
          </span>
          <input
            class="m3-switch"
            type="checkbox"
            role="switch"
            checked={prefs.reviewBoxEnabled}
            disabled={busy}
            onchange={(e) => save({ key: 'reviewBoxEnabled', value: e.currentTarget.checked })}
          />
        </label>

        <button type="button" class="row-action joined-item" onclick={(e) => ongroups(e.currentTarget)}>
          <span class="badge t"><Icon name="workspaces" size={20} /></span>
          <span class="copy">
            <span class="title">گروه‌ها</span>
            <span class="sub">گروه بساز یا اسم و رنگش رو عوض کن.</span>
          </span>
          <Icon name="chevron-left" size={20} class="trail" />
        </button>

        <button type="button" class="row-action joined-item" onclick={(e) => ongoals(e.currentTarget)}>
          <span class="badge s"><Icon name="flag" size={20} /></span>
          <span class="copy">
            <span class="title">هدف‌ها</span>
            <span class="sub">یک تاریخ مهم انتخاب کن تا ببینی چند روز مونده.</span>
          </span>
          <Icon name="chevron-left" size={20} class="trail" />
        </button>
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      data-tour="set-focus"
      aria-expanded={open === 'focus'}
      onclick={(e) => void toggle('focus', e.currentTarget)}
    >
      <span class="badge p"><Icon name="timer" size={20} /></span>
      <span class="copy">
        <span class="title">تمرکز و صدا</span>
        <span class="sub">{goalSummary} · فقط زمان ثبت‌شده حساب می‌شه.</span>
      </span>
      <Icon name={open === 'focus' ? 'expand-less' : 'expand-more'} size={20} class="trail" />
    </button>
    {#if open === 'focus'}
      <div class="group-panel">
        <div class="goal-row joined-item">
          <label for="daily-focus-goal">
            <span class="badge p"><Icon name="target" size={20} /></span>
            <span>هدف تمرکز روزانه</span>
          </label>
          <div class="goal-controls">
            <input
              id="daily-focus-goal"
              type="text"
              inputmode="numeric"
              placeholder="۰ تا ۷۲۰ دقیقه"
              bind:value={goalDraft}
              disabled={busy}
            />
            <button type="button" class="pill-btn" disabled={busy} onclick={saveGoal}>ذخیره هدف</button>
            {#if prefs.dailyFocusGoalMinutes > 0}
              <button type="button" class="pill-btn quiet" disabled={busy} onclick={() => { goalDraft = ''; void save({ key: 'dailyFocusGoalMinutes', value: 0 }); }}>برداشتن هدف</button>
            {/if}
          </div>
        </div>

        <fieldset class="seg-group joined-item" disabled={busy}>
          <legend>
            <span class="badge s"><Icon name="graphic-eq" size={20} /></span>
            <span>صدای پس‌زمینه</span>
          </legend>
          <p class="sub">موقع تمرکز این صدا رو پخش کن.</p>
          <div class="seg-row">
            {#each ambientModes as [id, label] (id)}
              <label class={['pill-opt', { active: prefs.ambientNoiseMode === id }]}>
                <input
                  class="sr-only"
                  type="radio"
                  name="ambient-noise"
                  value={id}
                  checked={prefs.ambientNoiseMode === id}
                  onchange={() => save({ key: 'ambientNoiseMode', value: id })}
                />
                {#if prefs.ambientNoiseMode === id}<Icon name="check" size={16} />{/if}
                <span>{label}</span>
              </label>
            {/each}
          </div>
        </fieldset>

        <label class="switch-row joined-item">
          <span class="badge t"><Icon name="volume-up" size={20} /></span>
          <span class="copy">
            <span class="title">جلوه‌های صوتی</span>
            <span class="sub">زنگ پایان تمرکز رو بشنو.</span>
          </span>
          <input
            class="m3-switch"
            type="checkbox"
            role="switch"
            checked={prefs.soundEffectsEnabled}
            disabled={busy}
            onchange={(e) => save({ key: 'soundEffectsEnabled', value: e.currentTarget.checked })}
          />
        </label>

        {#if prefs.soundEffectsEnabled}
          <fieldset class="seg-group joined-item" disabled={busy}>
            <legend>
              <span class="badge s"><Icon name="notifications-active" size={20} /></span>
              <span>زنگ پایان تمرکز</span>
            </legend>
            <div class="seg-row joined-strip">
              {#each bellStyles as [id, label] (id)}
                <label class={['seg-opt', { active: prefs.finishBellStyle === id }]}>
                  <input
                    class="sr-only"
                    type="radio"
                    name="finish-bell"
                    value={id}
                    checked={prefs.finishBellStyle === id}
                    onchange={() => save({ key: 'finishBellStyle', value: id })}
                  />
                  {#if prefs.finishBellStyle === id}<Icon name="check" size={16} />{/if}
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
      data-tour="set-reminders"
      aria-expanded={open === 'reminders'}
      onclick={(e) => void toggle('reminders', e.currentTarget)}
    >
      <span class="badge s"><Icon name="notifications-active" size={20} /></span>
      <span class="copy">
        <span class="title">یادآوری و اعلان‌ها</span>
        <span class="sub">یادآوری وقتی بجنب بازه</span>
      </span>
      <Icon name={open === 'reminders' ? 'expand-less' : 'expand-more'} size={20} class="trail" />
    </button>
    {#if open === 'reminders'}
      <div class="group-panel">
        <label class="switch-row joined-item">
          <span class="badge s"><Icon name="notifications-active" size={20} /></span>
          <span class="copy">
            <span class="title">یادآور وظایف امروز</span>
            <span class="sub">وقتی بجنب بازه، وظایف باقی‌مونده رو نشون بده.</span>
          </span>
          <input
            class="m3-switch"
            type="checkbox"
            role="switch"
            checked={prefs.reminderEnabled}
            disabled={busy}
            onchange={(e) => save({ key: 'reminderEnabled', value: e.currentTarget.checked })}
          />
        </label>
        <div class="notif-row joined-item">
          <span class="badge n"><Icon name="bell" size={20} /></span>
          <span class="copy">
            <span class="title">اعلان‌ها</span>
            <span class="sub">{notifLabel}</span>
          </span>
          {#if notifState === 'default'}
            <button type="button" class="pill-btn" onclick={askNotifications}>اجازه دادن</button>
          {/if}
        </div>
        {#if notifState === 'denied' || notifState === 'unsupported'}
          <p class="sub hint-line joined-item">اعلان‌ها در دسترس نیستن. یادآور داخل بجنب کار می‌کنه.</p>
        {/if}
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      data-tour="set-calendar"
      aria-expanded={open === 'calendar'}
      onclick={(e) => void toggle('calendar', e.currentTarget)}
    >
      <span class="badge t"><Icon name="calendar" size={20} /></span>
      <span class="copy">
        <span class="title">تقویم و مناسبت‌ها</span>
        <span class="sub">{toPersianDigits(prefs.enabledOccasionCategories.length)} از ۴ دسته · تعطیلی‌ها همیشه مشخصن.</span>
      </span>
      <Icon name={open === 'calendar' ? 'expand-less' : 'expand-more'} size={20} class="trail" />
    </button>
    {#if open === 'calendar'}
      <div class="group-panel">
        <fieldset class="seg-group joined-item" aria-labelledby="primary-cal-title">
          <div id="primary-cal-title" class="row-title-inline">
            <span class="badge t"><Icon name="calendar" size={20} /></span>
            <span>تقویم اصلی</span>
          </div>
          <p class="sub">تاریخ پررنگ تقویم رو انتخاب کن.</p>
          <div class="seg-row joined-strip">
            {#each calendarSystems as [id, label] (id)}
              <label class={['seg-opt', { active: calendarView.system === id }]}>
                <input
                  class="sr-only"
                  type="radio"
                  name="calendar-system"
                  value={id}
                  checked={calendarView.system === id}
                  onchange={() => void pickCalendarSystem(id)}
                />
                {#if calendarView.system === id}<Icon name="check" size={16} />{/if}
                <span>{label}</span>
              </label>
            {/each}
          </div>
          {#if calSysNote}<p class="sub" role="status">{calSysNote}</p>{/if}
        </fieldset>
        <div class="joined-item joined-pad">
          <OccasionCategories
            selected={prefs.enabledOccasionCategories}
            disabled={busy}
            ontoggle={toggleOccasion}
          />
        </div>
        <button type="button" class="row-action joined-item" onclick={(e) => {
          syncTrigger = e.currentTarget;
          syncSheet ??= import('../calendar/CalendarSyncSheet.svelte');
          syncOpen = true;
        }}>
          <span class="badge p"><Icon name="download" size={20} /></span>
          <span class="copy">
            <span class="title">افزودن به تقویم گوشی</span>
            <span class="sub">از وظایف یک روز فایل بساز و توی تقویم دلخواهت بازش کن. تغییرهای بعدی خودکار منتقل نمی‌شن.</span>
          </span>
          <Icon name="chevron-left" size={20} class="trail" />
        </button>
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      data-tour="set-look"
      aria-expanded={open === 'appearance'}
      onclick={(e) => void toggle('appearance', e.currentTarget)}
    >
      <span class="badge p"><Icon name="palette" size={20} /></span>
      <span class="copy">
        <span class="title">ظاهر و حرکت</span>
        <span class="sub">{modeLabel} · {presetLabels[prefs.accentPreset]}</span>
      </span>
      <Icon name={open === 'appearance' ? 'expand-less' : 'expand-more'} size={20} class="trail" />
    </button>
    {#if open === 'appearance'}
      <div class="group-panel">
        <div class="joined-item">
          <ThemeChoice
            value={prefs.darkMode}
            disabled={busy}
            onchange={(value) => save({ key: 'darkMode', value })}
          />
        </div>

        <div class="joined-item">
          <AccentChoice
            value={prefs.accentPreset}
            {scheme}
            disabled={busy}
            onchange={(value) => save({ key: 'accentPreset', value })}
          />
        </div>

        {#if scheme === 'dark'}
          <label class="switch-row joined-item">
            <span class="badge s"><Icon name="moon" size={20} /></span>
            <span class="copy">
              <span class="title">مشکی خالص</span>
              <span class="sub">پس‌زمینه رو در حالت تیره مشکی کن.</span>
            </span>
            <input
              class="m3-switch"
              type="checkbox"
              role="switch"
              checked={prefs.oledBlack}
              disabled={busy}
              onchange={(e) => save({ key: 'oledBlack', value: e.currentTarget.checked })}
            />
          </label>
        {/if}

        <label class="switch-row joined-item">
          <span class="badge p"><Icon name="animation" size={20} /></span>
          <span class="copy">
            <span class="title">کاهش حرکت</span>
            <span class="sub">حرکت‌های فنری و جشن‌ها رو کمتر کن.</span>
          </span>
          <input
            class="m3-switch"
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
      data-tour="set-data"
      aria-expanded={open === 'data'}
      onclick={(e) => void toggle('data', e.currentTarget)}
    >
      <span class="badge p"><Icon name="folder-open" size={20} /></span>
      <span class="copy">
        <span class="title">داده‌ها و حریم خصوصی</span>
        <span class="sub">پشتیبان، بازیابی و دستیار هوش مصنوعی</span>
      </span>
      <Icon name={open === 'data' ? 'expand-less' : 'expand-more'} size={20} class="trail" />
    </button>
    {#if open === 'data'}
      <div class="group-panel">
        <div class="joined-item joined-inner-pad"><BackupPanel /></div>
        <button type="button" class="row-action joined-item" onclick={(e) => openAi(e.currentTarget)}>
          <span class="badge p"><Icon name="sparkles" size={20} /></span>
          <span class="copy">
            <span class="title">دستیار هوش مصنوعی</span>
            <span class="sub">مسیر بدون کلید یا اتصال مستقیم با کلید شخصی.</span>
          </span>
          <Icon name="chevron-left" size={20} class="trail" />
        </button>
      </div>
    {/if}
  </section>

  <section class="group">
    <button
      type="button"
      class="group-head"
      data-tour="set-help"
      aria-expanded={open === 'about'}
      onclick={(e) => void toggle('about', e.currentTarget)}
    >
      <span class="badge n"><Icon name="info" size={20} /></span>
      <span class="copy">
        <span class="title">راهنما و درباره بجنب</span>
        <span class="sub">راه‌اندازی، داده‌های نمونه و به‌روزرسانی</span>
      </span>
      <Icon name={open === 'about' ? 'expand-less' : 'expand-more'} size={20} class="trail" />
    </button>
    {#if open === 'about'}
      <div class="group-panel">
        <button type="button" class="row-action joined-item" onclick={() => {
          tourPicker ??= import('../onboarding/TourPicker.svelte');
          tourPickerOpen = true;
        }}>
          <span class="badge p"><Icon name="menu-book" size={20} /></span>
          <span class="copy">
            <span class="title">راهنمای بخش‌ها</span>
            <span class="sub">یک بخش رو انتخاب کن تا با هم مرورش کنیم.</span>
          </span>
          <Icon name="chevron-left" size={20} class="trail" />
        </button>

        <button type="button" class="row-action joined-item" onclick={() => { onboardingOpen = true; }}>
          <span class="badge p"><Icon name="menu-book" size={20} /></span>
          <span class="copy">
            <span class="title">دیدن دوبارهٔ راه‌اندازی</span>
            <span class="sub">مراحل شروع بجنب رو دوباره ببین.</span>
          </span>
          <Icon name="chevron-left" size={20} class="trail" />
        </button>

        <label class="switch-row joined-item">
          <span class="badge t"><Icon name="science" size={20} /></span>
          <span class="copy">
            <span class="title">حالت دمو (داده‌های نمونه)</span>
            <span class="sub">{demoActive ? 'فضای نمونه فعاله — تغییراتت در فضای نمونه می‌مونن.' : 'تغییراتت در فضای نمونه می‌مونن.'}</span>
          </span>
          <input
            class="m3-switch"
            type="checkbox"
            role="switch"
            checked={demoActive}
            disabled={demoBusy}
            onchange={(e) => toggleDemo(e.currentTarget.checked)}
          />
        </label>

        {#if installedWindow || installState?.installed}
          <p class="joined-item" role="status">بجنب نصب شده</p>
        {:else if browserInstall}
          <button type="button" class="row-action joined-item" onclick={() => {
            installHint ??= import('../onboarding/InstallHint.svelte');
            installOpen = true;
          }}>
            <span class="badge s"><Icon name="plus" size={20} /></span>
            <span class="copy">
              <span class="title">افزودن به صفحه اصلی</span>
              <span class="sub">راه نصب بجنب رو ببین.</span>
            </span>
            <Icon name="chevron-left" size={20} class="trail" />
          </button>
        {/if}
        {#if browserInstall && (installState?.installed || installState?.suppressed || installState?.nextEligibleDate)}
          <button type="button" class="row-action joined-item" onclick={() => void resetInstallDecision()}>
            نمایش دوبارهٔ راهنمای نصب
          </button>
        {/if}

        <div class="notif-row joined-item">
          <span class="badge {$updateReady ? 'p' : 'n'}"><Icon name="system-update" size={20} /></span>
          <span class="copy">
            <span class="title">به‌روزرسانی بجنب</span>
            <span class="sub">{$updateReady ? 'نسخه جدید آماده‌ست' : 'به‌روزرسانی آماده‌ای نیست'}</span>
          </span>
          {#if $updateReady && !updateDeferred}
            <div class="goal-controls">
              <button type="button" class="pill-btn" disabled={updating} onclick={applyUpdate}>
                {updating ? 'در حال ذخیره‌سازی…' : 'تازه‌سازی'}
              </button>
              <button type="button" class="pill-btn quiet" disabled={updating} onclick={() => { updateDeferred = true; }}>بعداً</button>
            </div>
          {/if}
        </div>

        <a class="row-action joined-item" href="https://github.com/theParsosa" target="_blank" rel="noopener noreferrer">
          <span class="badge p"><Icon name="code" size={20} /></span>
          <span class="copy">
            <span class="title">توسعه‌دهنده</span>
            <span class="sub">ساخته‌شده توسط <bdi dir="ltr">theParsosa</bdi> در <bdi dir="ltr">GitHub</bdi></span>
          </span>
          <Icon name="chevron-left" size={20} class="trail" />
        </a>

        <a class="row-action joined-item" href="https://donito.me/parsinator" target="_blank" rel="noopener noreferrer">
          <span class="badge s"><Icon name="sparkles" size={20} /></span>
          <span class="copy">
            <span class="title">حمایت از توسعه‌دهنده</span>
            <span class="sub">اگر بجنب به دردت می‌خوره، می‌تونی ازش حمایت کنی.</span>
          </span>
          <Icon name="chevron-left" size={20} class="trail" />
        </a>

        <a class="row-action joined-item" href="/licenses/THIRD_PARTY_NOTICES.txt" target="_blank" rel="noopener noreferrer">
          <span class="badge n"><Icon name="info" size={20} /></span>
          <span class="copy">
            <span class="title">مجوزهای متن‌باز</span>
            <span class="sub">فونت، آیکون‌ها و کتابخانه‌های استفاده‌شده</span>
          </span>
          <Icon name="chevron-left" size={20} class="trail" />
        </a>
      </div>
    {/if}
  </section>
</div>

<Onboarding
  open={onboardingOpen}
  replay={true}
  oncreate={() => { onboardingOpen = false; onadd?.(); }}
  ondemo={() => { onboardingOpen = false; void toggleDemo(true); }}
  onskip={() => { onboardingOpen = false; }}
/>
{#if tourPickerOpen && tourPicker}
  {#await tourPicker then { default: TourPicker }}
    <TourPicker
      open={tourPickerOpen}
      onselect={(sec) => {
        tourPickerOpen = false;
        if (sec === 'today' || sec === 'calendar' || sec === 'plan' || sec === 'analytics') {
          closeOverlay();
          pushTab(`/${sec}`);
        } else if (sec !== 'settings') {
          closeOverlay();
        }
        window.setTimeout(() => { window.dispatchEvent(new CustomEvent('bejonb:replay-tour', { detail: sec })); }, 350);
      }}
      onclose={() => { tourPickerOpen = false; }}
    />
  {/await}
{/if}
{#if installHint}
  {#await installHint then { default: InstallHint }}
    <InstallHint open={installOpen} onclose={() => { installOpen = false; void refreshInstallState(); }} />
  {:catch}
    <p role="alert">راهنمای نصب باز نشد.</p>
  {/await}
{/if}
{#if syncSheet}
  {#await syncSheet then { default: CalendarSyncSheet }}
    <CalendarSyncSheet open={syncOpen} returnFocus={syncTrigger} onclose={() => { syncOpen = false; }} />
  {:catch}
    <p role="alert">فایل تقویم باز نشد.</p>
  {/await}
{/if}

<style>
  .settings-body { display: grid; gap: 12px; padding-block: 8px 32px; overflow-anchor: none; min-inline-size: 0; max-inline-size: 100%; }
  .settings-hero {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 4px 14px;
    overflow: hidden;
  }
  .hero-copy h2 { margin: 0; font: var(--type-headline-l); }
  .hero-copy p { margin: 4px 0 0; font: var(--type-body-m); color: var(--md-on-surface-variant); }
  .hero-emblem {
    position: relative;
    display: grid;
    place-items: center;
    flex: none;
    inline-size: 76px;
    block-size: 76px;
    border: 0;
    background: transparent;
    color: var(--md-on-primary);
    cursor: pointer;
  }
  .emblem-shape {
    position: absolute;
    inset: 0;
    border-radius: 26px;
    background: linear-gradient(135deg, var(--md-primary), var(--md-tertiary));
    transition: transform 380ms cubic-bezier(0.2, 0.9, 0.3, 1.2);
  }
  .emblem-glyph { position: relative; display: grid; place-items: center; }
  .save-error { margin: 0; padding: 10px 14px; border-radius: var(--radius-control); background: var(--md-error-container); color: var(--md-on-error-container); }
  .group { display: grid; gap: 2px; min-inline-size: 0; max-inline-size: 100%; }
  .group-head {
    inline-size: 100%;
    max-inline-size: 100%;
    min-inline-size: 0;
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    text-align: start;
    min-block-size: 64px;
    padding: 12px 16px;
    border: 0;
    border-radius: 20px;
    background: var(--md-surface-container-low);
    color: inherit;
    cursor: pointer;
  }
  .group-head[aria-expanded='true'] {
    border-end-start-radius: var(--radius-join-inner);
    border-end-end-radius: var(--radius-join-inner);
  }
  .group-panel { display: grid; gap: 2px; min-inline-size: 0; max-inline-size: 100%; }
  .joined-item {
    min-inline-size: 0;
    max-inline-size: 100%;
    background: var(--md-surface-container-high);
    border-radius: var(--radius-join-inner);
  }
  .joined-item:last-child {
    border-end-start-radius: 20px;
    border-end-end-radius: 20px;
  }
  .joined-pad, .joined-inner-pad { padding: 12px 16px; }
  a.row-action { text-decoration: none; }
  .row-action, .switch-row, .notif-row {
    inline-size: 100%;
    max-inline-size: 100%;
    min-inline-size: 0;
    display: grid;
    grid-template-columns: 40px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    text-align: start;
    min-block-size: 60px;
    padding: 12px 16px;
    border: 0;
    color: inherit;
    cursor: pointer;
  }
  @media (max-width: 340px) {
    .group-head, .row-action, .switch-row, .notif-row, .joined-pad, .joined-inner-pad {
      padding: 10px 12px;
      gap: 8px;
    }
  }
  .notif-row { cursor: default; }
  .copy { flex: 1; min-inline-size: 0; display: grid; gap: 2px; }
  .title { font: var(--type-title-m); }
  .sub { font: var(--type-body-m); color: var(--md-on-surface-variant); margin: 0; }
  .hint-line { padding: 8px 16px; }
  .badge {
    display: grid;
    place-items: center;
    inline-size: 40px;
    block-size: 40px;
    border-radius: 13px;
    flex: none;
  }
  .badge.p { background: var(--md-primary-container); color: var(--md-on-primary-container); }
  .badge.s { background: var(--md-secondary-container); color: var(--md-on-secondary-container); }
  .badge.t { background: var(--md-tertiary-container); color: var(--md-on-tertiary-container); }
  .badge.n { background: var(--md-surface-container-highest); color: var(--md-on-surface-variant); }
  :global(.trail) { color: var(--md-on-surface-variant); flex: none; }
  .m3-switch {
    appearance: none;
    -webkit-appearance: none;
    position: relative;
    inline-size: 52px;
    block-size: 32px;
    margin: 0;
    border: 2px solid var(--md-outline);
    border-radius: 999px;
    background: var(--md-surface-container-highest);
    flex: none;
    cursor: pointer;
    transition: background-color 180ms ease, border-color 180ms ease;
  }
  .m3-switch::after {
    content: '';
    position: absolute;
    inset-block-start: 50%;
    inset-inline-start: 6px;
    inline-size: 16px;
    block-size: 16px;
    border-radius: 50%;
    background: var(--md-outline);
    transform: translateY(-50%);
    transition: transform 180ms ease, inline-size 180ms ease, block-size 180ms ease, background-color 180ms ease;
  }
  .m3-switch:checked {
    border-color: var(--md-primary);
    background: var(--md-primary);
  }
  .m3-switch:checked::after {
    inline-size: 24px;
    block-size: 24px;
    background: var(--md-on-primary);
    transform: translate(calc(-20px), -50%);
  }
  :global([dir='ltr']) .m3-switch:checked::after {
    transform: translate(20px, -50%);
  }
  .m3-switch:focus-visible { outline: 2px solid var(--md-primary); outline-offset: 2px; }
  .seg-group { border: 0; padding: 12px 16px; margin: 0; display: grid; gap: 8px; min-inline-size: 0; max-inline-size: 100%; }
  .seg-group legend, .row-title-inline { display: flex; align-items: center; gap: 12px; font: var(--type-title-m); padding: 0; min-inline-size: 0; }
  .seg-row, .goal-controls { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; min-inline-size: 0; }
  .joined-strip {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
    gap: 0;
    inline-size: 100%;
    max-inline-size: 100%;
    min-inline-size: 0;
    border: 1px solid var(--md-outline);
    border-radius: 999px;
    overflow: hidden;
  }
  @media (max-width: 340px) {
    .seg-group { padding: 10px 12px; }
    .joined-strip { grid-template-columns: 1fr; border-radius: 18px; }
    .joined-strip .seg-opt + .seg-opt { border-inline-start: 0; border-block-start: 1px solid var(--md-outline); }
  }
  .seg-opt {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-block-size: var(--target-min);
    padding-inline: 10px;
    background: transparent;
    color: var(--md-on-surface);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .seg-opt + .seg-opt { border-inline-start: 1px solid var(--md-outline); }
  .seg-opt.active { background: var(--md-secondary-container); color: var(--md-on-secondary-container); }
  .pill-opt {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    min-block-size: var(--target-min);
    padding-inline: 12px;
    border: 1px solid color-mix(in srgb, var(--md-outline-variant) 60%, transparent);
    border-radius: 999px;
    background: var(--md-surface-container);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .pill-opt.active { background: var(--md-secondary-container); color: var(--md-on-secondary-container); border-color: transparent; }
  .pill-btn {
    min-block-size: var(--target-min);
    padding-inline: 16px;
    border: 0;
    border-radius: 999px;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .pill-btn.quiet { background: var(--md-surface-container); color: var(--md-on-surface-variant); }
  .goal-row { display: grid; gap: 10px; padding: 12px 16px; min-inline-size: 0; max-inline-size: 100%; }
  .goal-row label { display: flex; align-items: center; gap: 12px; font: var(--type-title-m); min-inline-size: 0; }
  .goal-row input {
    flex: 1 1 8rem;
    min-inline-size: 0;
    max-inline-size: 100%;
    min-block-size: var(--target-min);
    padding-inline: 12px;
    border: 1px solid var(--md-outline-variant);
    border-radius: var(--radius-control);
    background: var(--md-surface-container);
    font: inherit;
  }
  .sr-only { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; margin: 0; opacity: 0; cursor: pointer; }
</style>
