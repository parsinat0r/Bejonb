<script lang="ts">
  import { todayIso } from '../../lib/domain/date/gregorian';
  import { clearTourState, readInstallState, readTourState, writeTourState, type TourSection } from '../../lib/data/guidance';
  import { isEligibleForInstallGuide, isStandaloneWindow } from '../../lib/services/install-prompt';
  import { app } from '../../lib/state/app.svelte';
  import Spotlight from '../../lib/ui/Spotlight.svelte';
  import InstallHint from './InstallHint.svelte';
  import { TOUR_STEPS } from './tour-steps';

  let { activeTab, overlayOpen }: {
    activeTab: string;
    overlayOpen: boolean;
  } = $props();

  let activeSection = $state<TourSection | null>(null);
  let stepIndex = $state(0);
  let targetEl = $state<HTMLElement | null>(null);
  let resolvedCopy = $state('');
  let installOpen = $state(false);
  let installChecked = false;

  async function maybeShowInstall() {
    if (installChecked || activeSection || overlayOpen || document.hidden || document.querySelector('dialog[open]')) return;
    if (app.repository?.isDemoMode()) return;
    installChecked = true;
    const state = await readInstallState();
    const device = await app.repository?.device().catch(() => null);
    if (isEligibleForInstallGuide({
      standalone: isStandaloneWindow(),
      state,
      legacySeen: Boolean(device?.installHintSeen),
      today: todayIso(),
    })) {
      installOpen = true;
    }
  }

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
    if (app.repository?.isDemoMode()) return;
    if (overlayOpen || document.hidden || document.querySelector('dialog[open]')) return;
    const saved = await readTourState(section);
    if (saved && (saved.status === 'completed' || saved.status === 'skipped')) {
      if (section === 'today') void maybeShowInstall();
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
  }
</script>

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
