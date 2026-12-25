<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { app } from './lib/state/app.svelte';
  import { closeOverlay, installNavigation, nav, openOverlay, pushTab, tabs } from './lib/state/navigation.svelte';
  import { isRecurring } from './lib/domain/engine/recurrence';
  import { reducedMotion } from './lib/motion/motion-tokens';
  import type { EditScope } from './lib/domain/engine/task-actions';
  import { undoQueue } from './lib/state/undo.svelte';
  let focusModule = $state.raw<typeof import('./lib/state/focus-view.svelte')>();
  let focusOpen = $state(false);
  let focusMini = $state<Promise<typeof import('./routes/focus/FocusMiniBar.svelte')>>();
  let focusOverlay = $state<Promise<typeof import('./routes/focus/FocusOverlay.svelte')>>();
  let focusLauncher = $state<Promise<typeof import('./routes/focus/PomodoroLauncher.svelte')>>();
  let storyOverlay = $state<Promise<typeof import('./routes/today/StudyStoryOverlay.svelte')>>();
  let settingsOverlay = $state<Promise<typeof import('./routes/settings/SettingsOverlay.svelte')>>();
  let guidanceHost = $state<Promise<typeof import('./routes/onboarding/GuidanceHost.svelte')>>();
  let aiHost = $state<Promise<typeof import('./routes/ai/AssistantHost.svelte')>>();
  let aiOpen = $state(false);
  let aiTrigger = $state<HTMLElement | null>(null);

  function openAi(trigger?: HTMLElement) {
    aiTrigger = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    aiHost ??= import('./routes/ai/AssistantHost.svelte');
    aiOpen = true;
  }

  function closeAi() {
    aiOpen = false;
    const t = aiTrigger;
    aiTrigger = null;
    void tick().then(() => t?.focus({ preventScroll: true }));
  }

  function loadFocusUI() {
    focusLauncher ??= import('./routes/focus/PomodoroLauncher.svelte');
    focusOverlay ??= import('./routes/focus/FocusOverlay.svelte');
    focusMini ??= import('./routes/focus/FocusMiniBar.svelte');
  }

  $effect(() => {
    if (nav.overlay === 'story') storyOverlay ??= import('./routes/today/StudyStoryOverlay.svelte');
    if (nav.overlay === 'settings') settingsOverlay ??= import('./routes/settings/SettingsOverlay.svelte');
  });

  async function ensureFocus() {
    focusModule ??= await import('./lib/state/focus-view.svelte');
    return focusModule.focusView;
  }

  async function openFocus(item: StudyItem, date: string, trigger: HTMLElement) {
    const view = await ensureFocus();
    loadFocusUI();
    view.openFor(item, date, trigger);
    focusOpen = view.launcherOpen;
  }

  async function openFreeFocus(trigger: HTMLElement) {
    const view = await ensureFocus();
    loadFocusUI();
    view.openFree(trigger);
    focusOpen = view.launcherOpen;
  }
  import type { TodayOccurrence } from './routes/today/today-selectors';
  import type { StudyItem } from './lib/domain/model';
  import type { Overlay, Tab } from './lib/state/navigation.svelte';
  import Dock from './lib/ui/Dock.svelte';
  import UndoSnackbar from './lib/ui/UndoSnackbar.svelte';
  import { createTodayActions } from './routes/today/today-actions.svelte';
  import { installTouchChromeGuard } from './lib/ui/touch-chrome';
  import Icon from './lib/ui/Icon.svelte';
  import RouteBoundary from './lib/ui/RouteBoundary.svelte';
  import { clampedScrollIndex, isNearSnap, snapLeftForIndex } from './lib/ui/pager';
  import Today from './routes/Today.svelte';

  type LazyTab = Exclude<Tab, '/today'>;
  type AnyRouteModule = { default: import('svelte').Component<any> };
  const loaders = {
    '/calendar': () => import('./routes/Calendar.svelte'),
    '/plan': () => import('./routes/Plan.svelte'),
    '/analytics': () => import('./routes/Analytics.svelte'),
  };
  let routeLoads = $state.raw<Partial<Record<LazyTab, Promise<AnyRouteModule>>>>({});
  let mountedTabs = $state<Record<Tab, boolean>>({
    '/today': true,
    '/calendar': false,
    '/plan': false,
    '/analytics': false,
  });

  function loadTab(tab: LazyTab): Promise<AnyRouteModule> {
    let promise = routeLoads[tab];
    if (!promise) {
      promise = loaders[tab]() as Promise<AnyRouteModule>;
      // The boundary owns the error even if its tab has not rendered yet.
      void promise.catch(() => {});
      routeLoads = { ...routeLoads, [tab]: promise };
    }
    return promise;
  }

  function retryTab(tab: LazyTab) {
    const next = { ...routeLoads };
    delete next[tab];
    routeLoads = next;
    void loadTab(tab);
  }

  const savedScroll: Partial<Record<Tab, number>> = {};

  const overlayTitles: Record<Exclude<Overlay, null>, string> = {
    settings: 'تنظیمات',
    focus: 'تمرکز',
    story: 'داستان مطالعه',
  };

  let pager: HTMLDivElement;
  let settingsButton = $state<HTMLElement>();
  let closeButton = $state<HTMLButtonElement>();
  let opener: HTMLElement | null = null;
  let storyDate = $state('');
  let storyWeekEnd = $state<string>();
  function openStory(date: string, trigger: HTMLElement, weekEnd?: string) {
    storyDate = date;
    storyWeekEnd = weekEnd;
    opener = trigger;
    openOverlay('story');
  }

  let previousTab: Tab = '/today';
  let previousOverlay: Overlay = null;
  let pagerTarget: Tab | null = null;
  let fromPager = false;
  const todayActions = createTodayActions();
  let editor = $state<Promise<typeof import('./routes/today/TaskEditorSheet.svelte')>>();
  let editorOpen = $state(false);
  let editorTrigger = $state<HTMLElement | null>(null);
  let editorDate = $state(todayActions.selectedDate);
  let editorToday = $state(todayActions.today);

  let editingItem = $state.raw<StudyItem | null>(null);

  function openEditor(trigger: HTMLElement, item: StudyItem | null = null, date = todayActions.selectedDate) {
    if (editorOpen || todayActions.busy) return;
    editorTrigger = trigger;
    editingItem = item;
    editorDate = date;
    editorToday = todayActions.today;
    editor ??= import('./routes/today/TaskEditorSheet.svelte');
    editorOpen = true;
  }

  async function addFromDock(trigger: HTMLElement) {
    if (nav.tab === '/plan') {
      const { planView } = await loaders['/plan']();
      if (nav.tab === '/plan') openEditor(trigger, null, planView.selectedDate);
      return;
    }
    if (nav.tab === '/calendar') {
      const { calendarView } = await loaders['/calendar']();
      if (nav.tab === '/calendar') openEditor(trigger, null, calendarView.selectedDate);
      return;
    }
    openEditor(trigger, null, nav.tab === '/analytics' ? todayActions.today : todayActions.selectedDate);
  }

  let rowScopeOpen = $state(false);
  let scopeDialog = $state<Promise<typeof import('./routes/today/ScopeDialog.svelte')>>();
  let rowAction = $state.raw<{
    kind: 'delete' | 'snooze'; row: TodayOccurrence; date: string; trigger: HTMLElement;
  }>();
  let rowError = $state('');

  function onrowaction(kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement, date = todayActions.selectedDate) {
    if (rowScopeOpen || todayActions.busy) return;
    rowAction = { kind, row, trigger, date };
    rowError = '';
    if (kind === 'snooze' && !isRecurring(row.item)) void applyRowAction('ALL');
    else {
      scopeDialog ??= import('./routes/today/ScopeDialog.svelte');
      rowScopeOpen = true;
    }
  }

  async function applyRowAction(scope: EditScope) {
    if (!rowAction || todayActions.busy) return;
    rowError = '';
    try {
      await todayActions.change(rowAction.kind, rowAction.row, rowAction.date, scope);
      rowScopeOpen = false;
    } catch {
      rowError = 'ذخیره نشد. دوباره تلاش کن.';
    }
  }

  let manager = $state<'groups' | 'goals' | null>(null);
  let managerTrigger = $state<HTMLElement | null>(null);
  let groupSheet = $state<Promise<typeof import('./lib/ui/SubjectManagerSheet.svelte')>>();
  let goalSheet = $state<Promise<typeof import('./lib/ui/GoalEditorSheet.svelte')>>();

  function openGroups(trigger: HTMLElement) {
    managerTrigger = trigger;
    groupSheet ??= import('./lib/ui/SubjectManagerSheet.svelte');
    manager = 'groups';
  }

  function openGoals(trigger: HTMLElement) {
    managerTrigger = trigger;
    goalSheet ??= import('./lib/ui/GoalEditorSheet.svelte');
    manager = 'goals';
  }

  let clearPagerSettle = () => {};
  let userScrollArmed = false;
  function movePager(tab: Tab, smooth = false) {
    clearPagerSettle();
    userScrollArmed = false;
    pagerTarget = tab;
    const width = pager.clientWidth;
    if (width <= 0) return;
    const target = snapLeftForIndex(tabs.indexOf(tab), width);
    pager.scrollTo({
      left: target,
      behavior: smooth && !reducedMotion() ? 'smooth' : 'instant',
    });
    if (!smooth || reducedMotion()) {
      requestAnimationFrame(() => {
        if (!pager || userScrollArmed || pagerTarget !== tab) return;
        const w = pager.clientWidth;
        if (w > 0 && tabs[clampedScrollIndex(pager.scrollLeft, w, tabs.length)] !== tab) {
          pager.scrollTo({ left: snapLeftForIndex(tabs.indexOf(tab), w), behavior: 'instant' });
        }
      });
    }
  }

  function showSettings(trigger?: HTMLElement) {
    opener = trigger ?? settingsButton ?? null;
    openOverlay('settings');
  }

  function onKeydown(event: KeyboardEvent) {
    if (nav.overlay && event.key === 'Escape') {
      event.preventDefault();
      closeOverlay();
    }
  }

  onMount(() => {
    todayActions.restoreDate();
    void ensureFocus().then((view) => {
      if (view.record || app.repository?.activeFocus()) {
        focusOverlay ??= import('./routes/focus/FocusOverlay.svelte');
        focusMini ??= import('./routes/focus/FocusMiniBar.svelte');
      }
      return view.recover();
    });

    let pointerDown = false;
    let lockedHeight = 0;
    let settleTimer = 0;
    let settleRaf = 0;
    let lastX = 0;
    let stableFrames = 0;
    let cancelled = false;
    const activeIdx = tabs.indexOf(nav.tab);
    const prewarmOrder: LazyTab[] = tabs
      .filter((t): t is LazyTab => t !== '/today' && t !== nav.tab)
      .sort((a, b) => Math.abs(tabs.indexOf(a) - activeIdx) - Math.abs(tabs.indexOf(b) - activeIdx));
    const scheduleIdle = (fn: () => void) => {
      if (typeof window.requestIdleCallback === 'function') {
        const id = window.requestIdleCallback(fn);
        return () => window.cancelIdleCallback(id);
      }
      const id = globalThis.setTimeout(fn, 250);
      return () => globalThis.clearTimeout(id);
    };
    let cancelPrewarm = () => {};
    const warmNext = (i: number) => {
      if (cancelled || i >= prewarmOrder.length) return;
      cancelPrewarm = scheduleIdle(() => {
        if (cancelled) return;
        // Defer non-urgent tab prewarming while the user is actively gesturing.
        if (pointerDown || lockedHeight > 0) {
          warmNext(i);
          return;
        }
        const t = prewarmOrder[i]!;
        void loadTab(t)
          .then(() => {
            if (!cancelled) mountedTabs[t] = true;
          })
          .catch(() => {})
          .finally(() => warmNext(i + 1));
      });
    };
    warmNext(0);

    function lockHeight() {
      if (lockedHeight > 0 || !pager) return;
      const activePanel = pager.children[tabs.indexOf(nav.tab)] as HTMLElement | undefined;
      const contentH = activePanel?.firstElementChild?.getBoundingClientRect().height ?? pager.clientHeight;
      const remaining = Math.max(0, window.innerHeight - pager.getBoundingClientRect().top);
      lockedHeight = Math.ceil(Math.max(contentH, remaining));
      pager.style.blockSize = `${lockedHeight}px`;
    }

    function releaseHeight() {
      if (!lockedHeight || !pager) return;
      lockedHeight = 0;
      pager.style.removeProperty('block-size');
    }

    function commitSettled() {
      if (!pager || pointerDown) return;
      const width = pager.clientWidth;
      if (width <= 0) return;
      const idx = clampedScrollIndex(pager.scrollLeft, width, tabs.length);
      const tab = tabs[idx]!;
      if (pagerTarget && tab !== pagerTarget) return;
      pagerTarget = null;
      releaseHeight();
      if (tab === nav.tab || editorOpen || rowScopeOpen || manager || nav.overlay || document.querySelector('dialog[open]')) return;
      savedScroll[nav.tab] = window.scrollY;
      mountedTabs[tab] = true;
      fromPager = true;
      pushTab(tab);
      fromPager = false;
      const targetY = savedScroll[tab] ?? 0;
      void tick().then(() => window.scrollTo({ top: targetY, behavior: 'instant' }));
    }

    function scheduleSettle() {
      window.clearTimeout(settleTimer);
      cancelAnimationFrame(settleRaf);
      stableFrames = 0;
      settleTimer = window.setTimeout(() => {
        const check = () => {
          if (!pager || pointerDown) return;
          const x = pager.scrollLeft;
          const w = pager.clientWidth;
          if (Math.abs(x - lastX) <= 0.5 && isNearSnap(x, w, tabs.length, 1)) {
            stableFrames += 1;
            if (stableFrames >= 2) {
              commitSettled();
              return;
            }
          } else {
            stableFrames = 0;
            lastX = x;
          }
          settleRaf = requestAnimationFrame(check);
        };
        lastX = pager.scrollLeft;
        settleRaf = requestAnimationFrame(check);
      }, 80);
    }

    const onScroll = () => {
      if (pagerTarget || nav.overlay || editorOpen || rowScopeOpen || manager || document.querySelector('dialog[open]')) return;
      if (lockedHeight === 0) lockHeight();
      scheduleSettle();
    };
    const onScrollEnd = () => {
      window.clearTimeout(settleTimer);
      cancelAnimationFrame(settleRaf);
      if (pagerTarget) {
        const w = pager.clientWidth;
        if (w > 0 && tabs[clampedScrollIndex(pager.scrollLeft, w, tabs.length)] === pagerTarget) {
          pagerTarget = null;
          releaseHeight();
        }
        return;
      }
      commitSettled();
    };
    clearPagerSettle = () => {
      window.clearTimeout(settleTimer);
      cancelAnimationFrame(settleRaf);
      stableFrames = 0;
    };
    const onPointerDown = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('dialog[open]')) return;
      pointerDown = true;
      userScrollArmed = true;
      pagerTarget = null;
    };
    const onPointerUp = () => {
      if (!pointerDown) return;
      pointerDown = false;
      scheduleSettle();
    };

    const stop = installNavigation((tab, overlay, change) => {
      mountedTabs[tab] = true;
      if (tab !== '/today') void loadTab(tab);
      if (tab !== previousTab) {
        savedScroll[previousTab] = window.scrollY;
      }
      if (!fromPager && ((change === 'initial' && tab !== '/today') || (change !== 'initial' && tab !== previousTab))) {
        pagerTarget = tab;
        // WebKit can cancel the scroll when the active panel changes the pager's layout.
        void tick().then(() => { if (nav.tab === tab) movePager(tab, change === 'tab'); });
        if (change === 'initial' && tab !== '/today') {
          void loadTab(tab).then(() => tick()).then(() => {
            if (nav.tab === tab && !userScrollArmed) movePager(tab, false);
          }).catch(() => {});
        }
      }
      if (overlay && !previousOverlay) {
        const active = document.activeElement;
        opener ??= active instanceof HTMLElement ? active : null;
        void tick().then(() => { if (nav.overlay) closeButton?.focus({ preventScroll: true }); });
      } else if (!overlay && previousOverlay) {
        if (previousOverlay === 'focus') focusModule?.focusView.handleOverlayDismissed();
        const target = opener;
        opener = null;
        void tick().then(() => target?.focus({ preventScroll: true }));
      }
      previousTab = tab;
      previousOverlay = overlay;
    });

    pager.addEventListener('pointerdown', onPointerDown, { passive: true });
    pager.addEventListener('pointerup', onPointerUp, { passive: true });
    pager.addEventListener('pointercancel', onPointerUp, { passive: true });
    pager.addEventListener('touchstart', onPointerDown, { passive: true });
    pager.addEventListener('touchend', onPointerUp, { passive: true });
    pager.addEventListener('touchcancel', onPointerUp, { passive: true });
    pager.addEventListener('wheel', onPointerDown, { passive: true });
    pager.addEventListener('scroll', onScroll, { passive: true });
    pager.addEventListener('scrollend', onScrollEnd, { passive: true });
    const handleVisibility = () => {
      if (document.hidden) {
        focusModule?.focusView.stopAudio();
      } else {
        todayActions.refreshToday();
        focusModule?.focusView.handleVisibilityChange();
      }
    };
    const handlePageHide = () => { focusModule?.focusView.stopAudio(); };
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    const dateTimer = window.setInterval(() => todayActions.refreshToday(), 60_000);

    const onResize = () => { releaseHeight(); movePager(nav.tab); };
    const viewport = window.visualViewport;
    const updateKeyboardInset = () => {
      const inset = viewport?.scale === 1
        ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
        : 0;
      document.documentElement.style.setProperty('--keyboard-inset', `${inset}px`);
    };

    const removeTouchGuard = installTouchChromeGuard(document);
    const guidanceTimer = window.setTimeout(() => {
      guidanceHost ??= import('./routes/onboarding/GuidanceHost.svelte');
    }, 900);
    window.addEventListener('resize', onResize);
    viewport?.addEventListener('resize', updateKeyboardInset);
    viewport?.addEventListener('scroll', updateKeyboardInset);
    updateKeyboardInset();
    return () => {
      cancelled = true;
      cancelPrewarm();
      window.clearTimeout(settleTimer);
      cancelAnimationFrame(settleRaf);
      releaseHeight();
      stop();
      pager.removeEventListener('pointerdown', onPointerDown);
      pager.removeEventListener('pointerup', onPointerUp);
      pager.removeEventListener('pointercancel', onPointerUp);
      pager.removeEventListener('touchstart', onPointerDown);
      pager.removeEventListener('touchend', onPointerUp);
      pager.removeEventListener('touchcancel', onPointerUp);
      pager.removeEventListener('wheel', onPointerDown);
      pager.removeEventListener('scroll', onScroll);
      pager.removeEventListener('scrollend', onScrollEnd);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      clearInterval(dateTimer);
      removeTouchGuard();
      window.clearTimeout(guidanceTimer);
      window.removeEventListener('resize', onResize);
      viewport?.removeEventListener('resize', updateKeyboardInset);
      viewport?.removeEventListener('scroll', updateKeyboardInset);
      document.documentElement.style.removeProperty('--keyboard-inset');
    };
  });
</script>

<svelte:window onkeydown={onKeydown} />

<div inert={nav.overlay !== null}>
  <main class="app-shell" lang="fa" dir="rtl">
    {#if nav.tab !== '/today'}
      <header class="shell-header">
        <div class="brand">
          <img class="brand-mark" src="/icons/logo-128.webp" alt="" width="28" height="28" />
          <h1 class="brand-name">بجنب</h1>
        </div>
        <div class="shell-actions">
          <button class="shell-icon" type="button" aria-label="تنظیمات" bind:this={settingsButton} onclick={() => showSettings()}>
            <Icon name="settings" size={22} />
          </button>
        </div>
      </header>
    {/if}

    <div class="tab-pager" bind:this={pager}>
      {#each tabs as tab (tab)}
        <section class="tab-panel" data-tab={tab} data-active={nav.tab === tab} aria-hidden={nav.tab !== tab} inert={nav.tab !== tab}>
          <div class="tab-panel-inner">
            {#if mountedTabs[tab] || nav.tab === tab}
              {#if tab === '/today'}
                <RouteBoundary>
                  <Today date={todayActions.selectedDate} today={todayActions.today} busy={todayActions.busy}
                    onselect={todayActions.pick} onadd={openEditor} onedit={openEditor} ontoggle={todayActions.toggle} {onrowaction} ongroups={openGroups} ongoals={openGoals}
                    onfocus={openFocus} onfreefocus={openFreeFocus} onstory={openStory} onsettings={showSettings} onai={openAi} />
                </RouteBoundary>
              {:else if routeLoads[tab]}
                {#if tab === '/plan' || tab === '/calendar'}
                  <RouteBoundary load={routeLoads[tab]!} onretry={() => retryTab(tab)} props={{
                    busy: todayActions.busy, active: nav.tab === tab, openEditor, toggle: todayActions.toggle, rowAction: onrowaction, error: todayActions.error,
                  }} />
                {:else}
                  <RouteBoundary load={routeLoads[tab]!} onretry={() => retryTab(tab)} props={{ onstory: openStory }} />
                {/if}
              {/if}
            {/if}
          </div>
        </section>
      {/each}
    </div>
  </main>

  {#if todayActions.error}<p class="today-error" role="alert">{todayActions.error}</p>{/if}
  {#if rowError && !rowScopeOpen}<p class="today-error" role="alert">{rowError}</p>{/if}
  <UndoSnackbar action={undoQueue.modalOpen ? undefined : undoQueue.current} busy={todayActions.busy}
    onundo={todayActions.runUndo} />
  {#if focusMini}
    {#await focusMini then { default: MiniBar }}
      <MiniBar />
    {/await}
  {/if}
  <Dock tab={nav.tab} overlayOpen={nav.overlay !== null || editorOpen || rowScopeOpen || manager !== null || (focusOpen && Boolean(focusModule?.focusView.launcherOpen))} fabOnRight={app.preferences.fabOnRight}
    onSelect={pushTab} onAdd={todayActions.busy ? undefined : addFromDock} />
</div>

{#snippet loadError(onretry: () => void, ondismiss: () => void)}
  <div class="editor-load-error" role="alert">
    <span>این بخش باز نشد.</span>
    <div class="load-error-actions">
      <button type="button" class="shell-action" onclick={onretry}>تلاش دوباره</button>
      <button type="button" class="shell-action" onclick={ondismiss}>بستن</button>
    </div>
  </div>
{/snippet}

{#if editor}
  {#await editor then { default: Editor }}
    <Editor open={editorOpen} date={editorDate} today={editorToday} item={editingItem} returnFocus={editorTrigger}
      onsave={todayActions.save} onclose={() => { editorOpen = false; }} />
  {:catch}
    {@render loadError(
      () => { editor = import('./routes/today/TaskEditorSheet.svelte'); },
      () => { editor = undefined; editorOpen = false; editorTrigger?.focus({ preventScroll: true }); },
    )}
  {/await}
{/if}

{#if rowAction && scopeDialog}
  {#await scopeDialog then { default: Scope }}
    <Scope open={rowScopeOpen} kind={rowAction.kind} recurring={isRecurring(rowAction.row.item)}
      busy={todayActions.busy} error={rowError} returnFocus={rowAction.trigger}
      onselect={applyRowAction} onclose={() => { rowScopeOpen = false; rowError = ''; }} />
  {:catch}
    {@render loadError(
      () => { scopeDialog = import('./routes/today/ScopeDialog.svelte'); },
      () => { scopeDialog = undefined; rowScopeOpen = false; rowError = ''; rowAction?.trigger?.focus({ preventScroll: true }); },
    )}
  {/await}
{/if}

{#if groupSheet}
  {#await groupSheet then { default: GroupSheet }}
    <GroupSheet open={manager === 'groups'} returnFocus={managerTrigger} onclose={() => { manager = null; }} />
  {:catch}
    {@render loadError(
      () => { groupSheet = import('./lib/ui/SubjectManagerSheet.svelte'); },
      () => { groupSheet = undefined; manager = null; managerTrigger?.focus({ preventScroll: true }); },
    )}
  {/await}
{/if}
{#if goalSheet}
  {#await goalSheet then { default: GoalSheet }}
    <GoalSheet open={manager === 'goals'} today={todayActions.today} returnFocus={managerTrigger} onclose={() => { manager = null; }} />
  {:catch}
    {@render loadError(
      () => { goalSheet = import('./lib/ui/GoalEditorSheet.svelte'); },
      () => { goalSheet = undefined; manager = null; managerTrigger?.focus({ preventScroll: true }); },
    )}
  {/await}
{/if}

{#if focusLauncher}
  {#await focusLauncher then { default: Launcher }}
    <Launcher />
  {:catch}
    {@render loadError(
      () => { focusLauncher = import('./routes/focus/PomodoroLauncher.svelte'); },
      () => { focusLauncher = undefined; },
    )}
  {/await}
{/if}

{#if nav.overlay === 'focus' && focusOverlay}
  {#await focusOverlay then { default: Overlay }}
    <Overlay />
  {:catch}
    {@render loadError(
      () => { focusOverlay = import('./routes/focus/FocusOverlay.svelte'); },
      () => { focusOverlay = undefined; closeOverlay(); },
    )}
  {/await}
{:else if nav.overlay === 'story' && storyOverlay}
  {#await storyOverlay then { default: Story }}
    <Story initialDate={storyDate} weekEnd={storyWeekEnd} today={todayActions.today} onclose={closeOverlay} />
  {:catch}
    {@render loadError(
      () => { storyOverlay = import('./routes/today/StudyStoryOverlay.svelte'); },
      () => { storyOverlay = undefined; closeOverlay(); },
    )}
  {/await}
{:else if nav.overlay}
  <div class="shell-overlay" role="dialog" aria-modal="true" aria-labelledby="overlay-title">
    <header class="shell-header">
      <button class="shell-icon" type="button" aria-label="بستن" bind:this={closeButton} onclick={closeOverlay}>
        <Icon name={nav.overlay === 'settings' ? 'arrow-back' : 'close'} size={22} />
      </button>
      <h2 id="overlay-title" class="route-heading">{overlayTitles[nav.overlay]}</h2>
      <span class="header-spacer" aria-hidden="true"></span>
    </header>
    {#if nav.overlay === 'settings' && settingsOverlay}
      {#await settingsOverlay then { default: Settings }}
        <Settings ongroups={openGroups} onai={openAi} />
      {:catch}
        {@render loadError(
          () => { settingsOverlay = import('./routes/settings/SettingsOverlay.svelte'); },
          () => { settingsOverlay = undefined; closeOverlay(); },
        )}
      {/await}
    {/if}
  </div>
{/if}

{#if aiHost && aiOpen}
  {#await aiHost then { default: Host }}
    <Host open={aiOpen} returnFocus={aiTrigger} onclose={closeAi} />
  {/await}
{/if}

{#if guidanceHost}
  {#await guidanceHost then { default: Guidance }}
    <Guidance activeTab={nav.tab} overlayOpen={nav.overlay !== null || editorOpen || rowScopeOpen || manager !== null || aiOpen || Boolean(focusModule?.focusView.launcherOpen) || Boolean(undoQueue.current)} />
  {/await}
{/if}

<style>
  .shell-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    min-block-size: 48px;
  }
  .shell-actions { display: flex; align-items: center; gap: 4px; }
  .shell-icon {
    display: grid;
    place-items: center;
    min-inline-size: 48px;
    min-block-size: 48px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--md-on-surface-variant);
  }
  .shell-icon:focus-visible { outline: 2px solid var(--md-primary); outline-offset: 2px; }
  .header-spacer { inline-size: 48px; }

  .tab-pager {
    display: flex;
    align-items: flex-start;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
    touch-action: pan-x pan-y;
    overflow-anchor: none;
  }

  .tab-panel {
    position: relative;
    flex: 0 0 100%;
    min-inline-size: 0;
    min-block-size: 1px;
    scroll-snap-align: start;
  }

  .tab-panel[data-active='false'] .tab-panel-inner {
    position: absolute;
    inset: 0 0 auto;
    overflow: hidden;
  }

  .today-error { pointer-events: none; }

  .today-error, .editor-load-error {
    position: fixed;
    z-index: 3;
    inset-block-end: 6rem;
    inset-inline: var(--space-4);
    margin: 0;
    padding: var(--space-3);
    background: var(--md-error-container);
    color: var(--md-on-error-container);
    border-radius: var(--radius-control);
  }
  .load-error-actions { display: flex; gap: var(--space-2); margin-block-start: var(--space-2); }

  .shell-overlay {
    position: fixed;
    z-index: 2;
    inset: 0;
    overflow: auto;
    overscroll-behavior: contain;
    padding-block-start: max(var(--space-6), env(safe-area-inset-top));
    padding-block-end: max(var(--space-6), env(safe-area-inset-bottom), var(--keyboard-inset, 0px));
    padding-inline: max(var(--space-6), env(safe-area-inset-left), env(safe-area-inset-right));
    background: var(--md-background);
    color: var(--md-on-background);
  }
</style>
