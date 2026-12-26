<script lang="ts">
  import { todayIso } from '../../lib/domain/date/gregorian';
  import { readInstallState, writeInstallState } from '../../lib/data/guidance';
  import {
    clearCapturedInstallPrompt,
    detectInstallPlatform,
    getCapturedInstallPrompt,
    canOfferInstallGuide,
    watchInstallWindow,
    nextEligibleAfterLater,
  } from '../../lib/services/install-prompt';
  import Icon from '../../lib/ui/Icon.svelte';
  import Sheet from '../../lib/ui/Sheet.svelte';

  let { open, onclose }: { open: boolean; onclose: () => void } = $props();

  const platform = detectInstallPlatform();
  let showSafariHelp = $state(false);
  let prompting = $state(false);
  let feedback = $state('');
  let promptFailed = $state(false);
  let eligibleWindow = $state(canOfferInstallGuide());
  let nativeEvent = $state.raw(getCapturedInstallPrompt());
  const hasNativePrompt = $derived(eligibleWindow && open && nativeEvent !== null);

  $effect(() => watchInstallWindow(() => {
    eligibleWindow = canOfferInstallGuide();
    if (!eligibleWindow) {
      clearCapturedInstallPrompt();
      nativeEvent = null;
    }
  }));

  $effect(() => {
    if (!eligibleWindow && open) onclose();
  });

  $effect(() => {
    window.addEventListener('bejonb-install-available', refreshPrompt);
    return () => window.removeEventListener('bejonb-install-available', refreshPrompt);
  });

  function refreshPrompt() {
    nativeEvent = getCapturedInstallPrompt();
  }

  async function saveDecision(patch: { suppressed?: boolean; installed?: boolean; nextEligibleDate?: string | null }) {
    const prev = await readInstallState();
    const ok = await writeInstallState({
      version: 1,
      suppressed: patch.suppressed ?? prev?.suppressed ?? false,
      installed: patch.installed ?? prev?.installed ?? false,
      lastShownAt: Date.now(),
      nextEligibleDate: patch.nextEligibleDate === undefined ? (prev?.nextEligibleDate ?? null) : patch.nextEligibleDate,
    });
    if (!ok) {
      feedback = 'انتخابت برای این بار ثبت شد. ممکنه دفعهٔ بعد دوباره راهنما رو ببینی.';
    }
  }

  async function later() {
    await saveDecision({ nextEligibleDate: nextEligibleAfterLater(todayIso()) });
    feedback = 'باشه، تا ۷ روز دیگه این راهنما رو نشون نمی‌دم.';
    onclose();
  }

  async function suppressForever() {
    await saveDecision({ suppressed: true, nextEligibleDate: null });
    feedback = 'دیگه خودکار نشونش نمی‌دم. راهنمای نصب توی تنظیمات هست.';
    onclose();
  }

  async function markAlreadyInstalled() {
    await saveDecision({ suppressed: true, installed: true, nextEligibleDate: null });
    onclose();
  }

  async function acknowledgeManual() {
    await saveDecision({ suppressed: true, nextEligibleDate: null });
    onclose();
  }

  async function triggerNativePrompt() {
    const ev = getCapturedInstallPrompt();
    if (!ev || prompting || !canOfferInstallGuide()) {
      promptFailed = true;
      return;
    }
    prompting = true;
    clearCapturedInstallPrompt();
    promptFailed = false;
    try {
      await ev.prompt();
      const choice = await ev.userChoice;
      if (!canOfferInstallGuide()) return;
      if (choice.outcome === 'accepted') {
        await saveDecision({ suppressed: true, nextEligibleDate: null });
        onclose();
      } else {
        await later();
      }
    } catch {
      promptFailed = true;
    } finally {
      prompting = false;
      refreshPrompt();
    }
  }
</script>

{#if eligibleWindow}
  <Sheet {open} title="بجنب رو به صفحهٔ اصلی اضافه کن" onclose={() => void later()}>
    <div class="install-guide" dir="rtl">
      <div class="guide-head">
        <img class="brand-mark" src="/icons/logo-128.webp" alt="" width="40" height="40" />
        <p class="intro">با یه لمس برنامه‌ات رو باز کن. بعد از اولین بار که بجنب کامل باز شد، آفلاین هم می‌تونی ازش استفاده کنی.</p>
      </div>

      {#if platform === 'ios-safari'}
        <h3>نصب روی آیفون با <bdi dir="ltr">Safari</bdi></h3>
        <ol class="install-steps">
          <li><span class="disc">۱</span><span>توی <bdi dir="ltr">Safari</bdi> روی دکمهٔ اشتراک‌گذاری (<bdi dir="ltr">Share</bdi>) بزن. اگه پیداش نکردی، منوی «بیشتر» رو باز کن.</span></li>
          <li><span class="disc">۲</span><span>پایین برو و «افزودن به صفحهٔ اصلی» (<bdi dir="ltr">Add to Home Screen</bdi>) رو انتخاب کن.</span></li>
          <li><span class="disc">۳</span><span>اگه گزینهٔ «باز کردن به‌صورت برنامه» (<bdi dir="ltr">Open as Web App</bdi>) رو دیدی، روشنش کن. اسم <bdi dir="ltr">Bejonb</bdi> رو نگه دار و روی «افزودن» (<bdi dir="ltr">Add</bdi>) بزن.</span></li>
        </ol>
        <button type="button" class="help-toggle" aria-expanded={showSafariHelp} onclick={() => { showSafariHelp = !showSafariHelp; }}>
          <span>گزینهٔ افزودن رو نمی‌بینی؟</span>
          <Icon name={showSafariHelp ? 'expand-less' : 'expand-more'} size={18} />
        </button>
        {#if showSafariHelp}
          <p class="note">پایین فهرست روی «ویرایش کنش‌ها» (<bdi dir="ltr">Edit Actions</bdi>) بزن و «افزودن به صفحهٔ اصلی» رو به فهرست برگردون.</p>
        {/if}
        <p class="note data-note">ممکنه داده‌های مرورگر توی نسخهٔ صفحهٔ اصلی دیده نشن. اگه اینجا وظیفه داری، اول از «تنظیمات ← داده‌ها و حریم خصوصی» پشتیبان بگیر و بعد توی برنامه بازیابیش کن.</p>
      {:else if platform === 'android-chrome'}
        <h3>نصب روی اندروید با <bdi dir="ltr">Chrome</bdi></h3>
        {#if hasNativePrompt}
          <p class="note">روی «نصب بجنب» بزن و نصب رو توی پنجرهٔ <bdi dir="ltr">Chrome</bdi> تأیید کن.</p>
          <button type="button" class="primary-btn" disabled={prompting} onclick={() => void triggerNativePrompt()}>
            {prompting ? 'منتظر تأیید تو هستیم…' : 'نصب بجنب'}
          </button>
        {/if}
        {#if promptFailed}
          <p class="note" role="alert">پنجرهٔ نصب باز نشد. از منوی <bdi dir="ltr">Chrome</bdi> مراحل بالا رو دنبال کن.</p>
        {/if}
        <h4>نصب از منوی <bdi dir="ltr">Chrome</bdi></h4>
        <ol class="install-steps">
          <li><span class="disc">۱</span><span>کنار نوار آدرس روی منوی سه‌نقطه بزن.</span></li>
          <li><span class="disc">۲</span><span>«نصب و ساخت میان‌بر» (<bdi dir="ltr">Install and create shortcut</bdi>) یا «افزودن به صفحهٔ اصلی» (<bdi dir="ltr">Add to Home screen</bdi>) رو انتخاب کن.</span></li>
          <li><span class="disc">۳</span><span>روی «نصب» (<bdi dir="ltr">Install</bdi>) بزن و مراحل روی صفحه رو دنبال کن. اگه «نصب برنامه» (<bdi dir="ltr">Install app</bdi>) رو مستقیم توی منو دیدی، همون رو بزن.</span></li>
        </ol>
      {:else if platform === 'embedded'}
        <p class="note">این صفحه رو روی آیفون با <bdi dir="ltr">Safari</bdi> یا روی اندروید با <bdi dir="ltr">Chrome</bdi> باز کن تا گزینه‌های نصب رو ببینی.</p>
      {:else}
        <p class="note">توی منوی مرورگرت دنبال «نصب برنامه» یا «افزودن به صفحهٔ اصلی» بگرد. اگه این گزینه‌ها رو ندیدی، می‌تونی همین‌جا از بجنب استفاده کنی.</p>
      {/if}

      {#if feedback}<p class="note" role="status">{feedback}</p>{/if}

      <div class="actions">
        <button type="button" class="primary-btn" onclick={() => void acknowledgeManual()}>متوجه شدم</button>
        <div class="secondary-actions">
          <button type="button" class="ghost-btn" onclick={() => void later()}>بعداً</button>
          <button type="button" class="ghost-btn" onclick={() => void suppressForever()}>دیگه نشون نده</button>
          <button type="button" class="ghost-btn" onclick={() => void markAlreadyInstalled()}>قبلاً نصبش کردم</button>
        </div>
      </div>
    </div>
  </Sheet>
{/if}

<style>
  .install-guide { display: grid; gap: 14px; padding-block-end: 8px; }
  .guide-head { display: flex; align-items: center; gap: 12px; }
  .brand-mark { flex: none; inline-size: 40px; block-size: 40px; object-fit: contain; -webkit-user-drag: none; }
  .intro { margin: 0; font: var(--type-body-m); color: var(--md-on-surface-variant); line-height: 1.6; }
  h3, h4 { margin: 0; font: var(--type-title-s); color: var(--md-on-surface); }
  .install-steps { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  .install-steps li { display: flex; align-items: flex-start; gap: 10px; font: var(--type-body-m); line-height: 1.55; }
  .disc {
    flex: none;
    inline-size: 28px;
    block-size: 28px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    font: var(--type-label-l);
    font-weight: 700;
  }
  .help-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-block-size: 48px;
    padding-inline: 12px;
    border: 1px solid var(--md-outline-variant);
    border-radius: var(--radius-control);
    background: var(--md-surface-container);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .note { margin: 0; font: var(--type-body-s); color: var(--md-on-surface-variant); line-height: 1.55; }
  .data-note { padding: 10px 12px; border-radius: var(--radius-chip); background: var(--md-surface-container-low); }
  .actions { display: grid; gap: 8px; }
  .primary-btn {
    min-block-size: 52px;
    padding-inline: 18px;
    border: 0;
    border-radius: 999px;
    background: var(--md-primary);
    color: var(--md-on-primary);
    font: var(--type-label-l);
    font-weight: 700;
    cursor: pointer;
  }
  .secondary-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; }
  .ghost-btn {
    min-block-size: 48px;
    padding-inline: 12px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--md-on-surface-variant);
    font: var(--type-label-m);
    cursor: pointer;
  }
</style>
