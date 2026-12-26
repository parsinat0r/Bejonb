<script lang="ts">
  import { todayIso } from '../../lib/domain/date/gregorian';
  import { openDatabase } from '../../lib/data/db';
  import { clearTourState, readInstallState, readTourState, writeSetupMarker, writeTourState, type TourSection } from '../../lib/data/guidance';
  import { canOfferInstallGuide, isEligibleForInstallGuide } from '../../lib/services/install-prompt';
  import { app } from '../../lib/state/app.svelte';
  import Spotlight from '../../lib/ui/Spotlight.svelte';
  import InstallHint from './InstallHint.svelte';
  import { completeSetupTransaction, readSetupEvidence, resolveSetupDecision } from './setup';
  import { TOUR_STEPS } from './tour-steps';

  let { activeTab, overlayOpen, oncreate }: {
    activeTab: string;
    overlayOpen: boolean;
    oncreate?: () => void;
  } = $props();

  let activeSection = $state<TourSection | null>(null);
  let stepIndex = $state(0);
  let targetEl = $state<HTMLElement | null>(null);
  let resolvedCopy = $state('');
  let installOpen = $state(false);
  let todayTourDone = $state(false);
  let installShown = $state(false);
  let setupChecked = $state(false);
  let setupOpen = $state(false);
  let setupPage = $state(0);
  let setupError = $state('');
  let setupExiting = false;
  let onboardingMod = $state<Promise<typeof import('./Onboarding.svelte')>>();

  $effect(() => {
    if (setupChecked || activeTab !== '/today' || overlayOpen) return;
    let cancelled = false;
    (async () => {
      try {
        const db = await openDatabase(globalThis.indexedDB);
        const evidence = await readSetupEvidence(db);
        db.close();
        if (cancelled) return;
        const decision = resolveSetupDecision(evidence);
        setupChecked = true;
        if (decision.kind === 'show' || decision.kind === 'resume') {
          setupPage = decision.page;
          void writeSetupMarker(decision.page, true);
          onboardingMod ??= import('./Onboarding.svelte');
          setupOpen = true;
        }
      } catch {
        if (!cancelled) setupChecked = true;
      }
    })();
    return () => { cancelled = true; };
  });

  async function finishSetup(action: 'skip' | 'create' | 'demo') {
    if (setupExiting) return;
    setupExiting = true;
    setupOpen = false;
    setupError = '';
    try {
      const db = await openDatabase(globalThis.indexedDB);
      await completeSetupTransaction(db);
      db.close();
    } catch {
      setupError = 'راه‌اندازی ذخیره نشد. می‌تونی از تنظیمات دوباره بازش کنی.';
    } finally {
      setupExiting = false;
    }
    if (action === 'create') {
      window.setTimeout(() => oncreate?.(), 60);
    } else if (action === 'demo') {
      await app.repository?.setDemoMode(true, todayIso()).catch(() => {});
    }
  }

  $effect(() => {
    if (!todayTourDone || installShown || activeTab !== '/today' || activeSection || overlayOpen) return;
    if (app.repository?.isDemoMode()) return;

    let timer: number;
    let generation = 0;
    async function showIfEligible(current: number) {
      if (document.hidden || document.querySelector('dialog[open], [role="alert"]')) {
        schedule(8_000);
        return;
      }
      const state = await readInstallState();
      const device = await app.repository?.device().catch(() => null);
      if (current !== generation || document.hidden || app.repository?.isDemoMode()) return;
      if (overlayOpen || document.querySelector('dialog[open], [role="alert"]')) {
        schedule(8_000);
        return;
      }
      if (isEligibleForInstallGuide({
        standalone: !canOfferInstallGuide(),
        state,
        legacySeen: Boolean(device?.installHintSeen),
        today: todayIso(),
      })) {
        installShown = true;
        installOpen = true;
      }
    }
    function schedule(delay: number) {
      clearTimeout(timer);
      const current = ++generation;
      if (!document.hidden) timer = window.setTimeout(() => void showIfEligible(current), delay);
    }
    const idle = () => schedule(8_000);
    const interaction = () => schedule(550);
    idle();
    document.addEventListener('visibilitychange', idle);
    window.addEventListener('scroll', idle, { passive: true });
    window.addEventListener('pointerup', interaction);
    window.addEventListener('keyup', interaction);
    return () => {
      generation++;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', idle);
      window.removeEventListener('scroll', idle);
      window.removeEventListener('pointerup', interaction);
      window.removeEventListener('keyup', interaction);
    };
  });

  const sectionForTab = (tab: string): TourSection | null => {
    if (tab === '/today') return 'today';
    if (tab === '/calendar') return 'calendar';
    if (tab === '/plan') return 'plan';
    if (tab === '/analytics') return 'analytics';
    return null;
  };

  function resolveStep(section: TourSection, idx: number): { el: HTMLElement | null; copy: string } {
    const step = TOUR_STEPS[section][idx];
    if (!step) return { el: null, copy: '' };
    const primary = document.querySelector<HTMLElement>(step.selector);
    if (primary && primary.getBoundingClientRect().width > 0) {
      return { el: primary, copy: step.copy };
    }
    if (step.fallbackSelector) {
      const fb = document.querySelector<HTMLElement>(step.fallbackSelector);
      if (fb && fb.getBoundingClientRect().width > 0) {
        return { el: fb, copy: step.fallbackCopy ?? step.copy };
      }
    }
    return { el: null, copy: step.copy };
  }

  async function maybeStart(section: TourSection) {
    if (!setupChecked || setupOpen) return;
    if (app.repository?.isDemoMode()) return;
    if (overlayOpen || document.hidden || document.querySelector('dialog[open]')) return;
    const saved = await readTourState(section);
    if (saved && (saved.status === 'completed' || saved.status === 'skipped')) {
      if (section === 'today') todayTourDone = true;
      return;
    }
    const steps = TOUR_STEPS[section];
    const startIdx = saved?.stepId ? Math.max(0, steps.findIndex((s) => s.id === saved.stepId)) : 0;
    const hit = resolveStep(section, startIdx);
    if (!hit.el) return;
    activeSection = section;
    stepIndex = startIdx;
    targetEl = hit.el;
    resolvedCopy = hit.copy;
  }

  $effect(() => {
    const section = sectionForTab(activeTab);
    if (!section || overlayOpen) {
      activeSection = null;
      return;
    }
    const timer = window.setTimeout(() => { void maybeStart(section); }, 550);
    return () => window.clearTimeout(timer);
  });

  export async function replay(section: TourSection) {
    await clearTourState(section);
    await maybeStart(section);
  }

  async function next() {
    if (!activeSection) return;
    const steps = TOUR_STEPS[activeSection];
    if (stepIndex >= steps.length - 1) {
      const sec = activeSection;
      activeSection = null;
      await writeTourState(sec, { version: 1, stepId: 'done', status: 'completed', updatedAt: Date.now() });
      if (sec === 'today') todayTourDone = true;
      return;
    }
    const nextIdx = stepIndex + 1;
    stepIndex = nextIdx;
    const hit = resolveStep(activeSection, nextIdx);
    targetEl = hit.el;
    resolvedCopy = hit.copy;
    await writeTourState(activeSection, { version: 1, stepId: steps[nextIdx]!.id, status: 'in_progress', updatedAt: Date.now() });
  }

  function prev() {
    if (!activeSection || stepIndex <= 0) return;
    const nextIdx = stepIndex - 1;
    stepIndex = nextIdx;
    const hit = resolveStep(activeSection, nextIdx);
    targetEl = hit.el;
    resolvedCopy = hit.copy;
  }

  async function skip() {
    if (!activeSection) return;
    const sec = activeSection;
    activeSection = null;
    await writeTourState(sec, { version: 1, stepId: TOUR_STEPS[sec][stepIndex]?.id ?? 'done', status: 'skipped', updatedAt: Date.now() });
    if (sec === 'today') todayTourDone = true;
  }
</script>

{#if setupOpen && onboardingMod}
  {#await onboardingMod then { default: Onboarding }}
    <Onboarding
      open={setupOpen}
      initialPage={setupPage}
      onpagechange={(p) => { setupPage = p; void writeSetupMarker(p, true); }}
      oncreate={() => void finishSetup('create')}
      ondemo={() => void finishSetup('demo')}
      onskip={() => void finishSetup('skip')}
    />
  {/await}
{/if}
{#if setupError}<p class="sr-alert" role="alert">{setupError}</p>{/if}
{#if activeSection}
  <Spotlight
    {targetEl}
    {stepIndex}
    totalSteps={TOUR_STEPS[activeSection].length}
    copy={resolvedCopy}
    onnext={() => void next()}
    onprev={prev}
    onskip={() => void skip()}
  />
{/if}
<InstallHint open={installOpen} onclose={() => { installOpen = false; }} />
