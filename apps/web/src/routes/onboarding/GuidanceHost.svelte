<script lang="ts">
  import { todayIso } from '../../lib/domain/date/gregorian';
  import { openDatabase } from '../../lib/data/db';
  import {
    clearTourState, readInstallState, readTourAutoEnabled, readTourState,
    writeSetupMarker, writeTourAutoEnabled, writeTourState, type TourSection,
  } from '../../lib/data/guidance';
  import { buildActiveStepList, ownerRootFor, resumeIndexFor, type ResolvedTourStep } from './tour-owner';
  import { canOfferInstallGuide, isEligibleForInstallGuide } from '../../lib/services/install-prompt';
  import { app } from '../../lib/state/app.svelte';
  import Spotlight from '../../lib/ui/Spotlight.svelte';
  import InstallHint from './InstallHint.svelte';
  import { completeSetupTransaction, readSetupEvidence, resolveSetupDecision } from './setup';

  let { activeTab, overlayOpen, oncreate }: {
    activeTab: string;
    overlayOpen: boolean;
    oncreate?: () => void;
  } = $props();

  let activeSection = $state<TourSection | null>(null);
  let activeSteps = $state<ResolvedTourStep[]>([]);
  let stepIndex = $state(0);
  let targetEl = $state<HTMLElement | null>(null);
  let resolvedTitle = $state('');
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

  async function maybeStart(section: TourSection, forced = false) {
    if (!setupChecked || setupOpen) return;
    if (!forced && app.repository?.isDemoMode()) return;
    if (!forced && (overlayOpen || document.hidden || document.querySelector('dialog[open]'))) return;
    if (!forced && !(await readTourAutoEnabled())) return;
    const saved = forced ? null : await readTourState(section);
    if (saved && (saved.status === 'completed' || saved.status === 'skipped')) {
      if (section === 'today') todayTourDone = true;
      return;
    }
    const owner = ownerRootFor(section);
    const steps = buildActiveStepList(section, owner);
    if (steps.length === 0) return;
    const startIdx = resumeIndexFor(steps, saved?.stepId);
    const current = steps[startIdx]!;
    activeSection = section;
    activeSteps = steps;
    stepIndex = startIdx;
    targetEl = current.el;
    resolvedTitle = current.title;
    resolvedCopy = current.body;
    await writeTourState(section, {
      version: 1, stepId: current.step.id, status: 'in_progress', updatedAt: Date.now(),
    });
  }

  $effect(() => {
    const section = sectionForTab(activeTab);
    if (!section || overlayOpen || !setupChecked || setupOpen) {
      activeSection = null;
      return;
    }
    const timer = window.setTimeout(() => { void maybeStart(section); }, 800);
    return () => window.clearTimeout(timer);
  });

  export async function replay(section: TourSection) {
    await clearTourState(section);
    await maybeStart(section, true);
  }

  $effect(() => {
    const onReplay = (event: Event) => {
      const section = (event as CustomEvent<TourSection>).detail;
      if (section) void replay(section);
    };
    window.addEventListener('bejonb:replay-tour', onReplay);
    return () => window.removeEventListener('bejonb:replay-tour', onReplay);
  });

  async function next() {
    if (!activeSection) return;
    if (stepIndex >= activeSteps.length - 1) {
      const sec = activeSection;
      activeSection = null;
      await writeTourState(sec, { version: 1, stepId: 'done', status: 'completed', updatedAt: Date.now() });
      if (sec === 'today') todayTourDone = true;
      return;
    }
    const nextIdx = stepIndex + 1;
    const current = activeSteps[nextIdx]!;
    stepIndex = nextIdx;
    targetEl = current.el;
    resolvedTitle = current.title;
    resolvedCopy = current.body;
    await writeTourState(activeSection, {
      version: 1, stepId: current.step.id, status: 'in_progress', updatedAt: Date.now(),
    });
  }

  async function prev() {
    if (!activeSection || stepIndex <= 0) return;
    const nextIdx = stepIndex - 1;
    const current = activeSteps[nextIdx]!;
    stepIndex = nextIdx;
    targetEl = current.el;
    resolvedTitle = current.title;
    resolvedCopy = current.body;
    await writeTourState(activeSection, {
      version: 1, stepId: current.step.id, status: 'in_progress', updatedAt: Date.now(),
    });
  }

  async function skip() {
    if (!activeSection) return;
    const sec = activeSection;
    const currentId = activeSteps[stepIndex]?.step.id ?? 'done';
    activeSection = null;
    await writeTourState(sec, { version: 1, stepId: currentId, status: 'skipped', updatedAt: Date.now() });
    if (sec === 'today') todayTourDone = true;
  }

  async function optOutAll() {
    const sec = activeSection;
    activeSection = null;
    await writeTourAutoEnabled(false);
    if (sec) {
      await writeTourState(sec, { version: 1, stepId: 'opt-out', status: 'skipped', updatedAt: Date.now() });
      if (sec === 'today') todayTourDone = true;
    }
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
    totalSteps={activeSteps.length}
    title={resolvedTitle}
    copy={resolvedCopy}
    onnext={() => void next()}
    onprev={() => void prev()}
    onskip={() => void skip()}
    onoptout={() => void optOutAll()}
  />
{/if}
<InstallHint open={installOpen} onclose={() => { installOpen = false; }} />
