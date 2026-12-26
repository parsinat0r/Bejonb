<script lang="ts">
  import { weekDates } from '../lib/domain/date/gregorian';
  import type { IsoDate, StudyItem } from '../lib/domain/model';
  import { toPersianDigits } from '../lib/domain/text/digits';
  import { formatDuration } from '../lib/domain/text/duration';
  import { bidiIsolate } from '../lib/domain/text/bidi';
  import { activeSubjects } from '../lib/domain/engine/goal-selectors';
  import { loggedFocusMinutes } from '../lib/domain/engine/focus-goal';
  import { effectiveAgendaItems } from '../lib/domain/engine/plan-projection';
  import { app } from '../lib/state/app.svelte';
  import Icon from '../lib/ui/Icon.svelte';
  import GoalCountdown from './today/GoalCountdown.svelte';
  import TodayHeader from './today/TodayHeader.svelte';
  import WeekMonth from './today/WeekMonth.svelte';
  import TodayAgenda from './today/TodayAgenda.svelte';
  import { todayRankedItems, visibleToday } from './today/today-selectors';
  import type { TodayOccurrence } from './today/today-selectors';

  let { date, today, busy, onselect, onadd, onedit, ontoggle, onrowaction, ongroups, ongoals, onfocus, onfreefocus, onsettings, onai, onstory, focusMinimized = false }: {
    date: IsoDate; today: IsoDate; busy: boolean;
    onselect: (date: IsoDate) => void; onadd: (trigger: HTMLElement) => void;
    onedit: (trigger: HTMLElement, item: StudyItem) => void;
    onrowaction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement) => void;
    ongroups: (trigger: HTMLElement) => void;
    ongoals: (trigger: HTMLElement) => void;
    ontoggle: (row: TodayOccurrence) => void;
    onfocus?: (item: StudyItem, date: IsoDate, trigger: HTMLElement) => void;
    onfreefocus?: (trigger: HTMLElement) => void;
    onsettings?: (trigger: HTMLElement) => void;
    focusMinimized?: boolean;
    onstory?: (date: IsoDate, trigger: HTMLElement) => void;
    onai?: (trigger: HTMLElement) => void;
  } = $props();

  let shield = $state<boolean | null>(null);
  const floorOnly = $derived(shield ?? app.preferences.floorShieldDefault);
  const items = $derived(effectiveAgendaItems({
    plan: app.activePlan,
    items: app.items,
    completions: app.completions,
    overrides: Object.values(app.dayOverrides),
    today,
  }));
  const completions = $derived(app.completions);
  let group = $state('');
  const groups = $derived(app.repository ? activeSubjects(app.repository) : []);
  const filter = $derived(groups.some(({ id }) => id === group) ? group : '');
  const filtered = $derived(filter ? items.filter(({ subjectId }) => subjectId === filter) : items);
  const unfiltered = $derived(filter ? visibleToday(items, completions, date) : null);
  const agenda = $derived(visibleToday(filtered, completions, date));
  const all = $derived([...agenda.pending, ...agenda.completed]);
  const unfilteredCount = $derived(unfiltered ? unfiltered.pending.length + unfiltered.completed.length : all.length);
  const filteredEmpty = $derived(Boolean(filter) && unfilteredCount > 0 && all.length === 0);
  const pending = $derived(floorOnly ? agenda.pending.filter(({ item }) => item.priority === 'P1') : agenda.pending);
  const completed = $derived(floorOnly ? agenda.completed.filter(({ item }) => item.priority === 'P1') : agenda.completed);
  const total = $derived(all.reduce((sum, { item }) => sum + item.estimatedMinutes, 0));
  const done = $derived(agenda.completed.reduce((sum, { item }) => sum + item.estimatedMinutes, 0));
  const ratio = $derived(total > 0 ? Math.min(1, done / total) : 0);
  const floor = $derived(all.filter(({ item }) => item.priority === 'P1'));
  const floorDone = $derived(floor.filter(({ done }) => done).length);
  const focusGoal = $derived(app.webPreferences.dailyFocusGoalMinutes);
  const focusDone = $derived(date === today && focusGoal > 0 ? loggedFocusMinutes(app.sessions, today) : 0);
  const ranked = $derived(todayRankedItems(pending.map(({ item }) => item), new Date(), date, completions, items));
  let cycleIndex = $state(0);
  const next = $derived(ranked.length ? ranked[cycleIndex % ranked.length] ?? ranked[0] : null);
  const nextGroup = $derived(next ? groups.find((g) => g.id === next.subjectId)?.name ?? 'عمومی' : '');
  const floorComplete = $derived(floor.length > 0 && floorDone === floor.length);
  let heroExpanded = $state(false);
  let heroDetailsMod = $state<Promise<typeof import('./today/HeroDetails.svelte')>>();
  let lastHeroDate = '';
  $effect(() => {
    if (date !== lastHeroDate) {
      lastHeroDate = date;
      heroExpanded = false;
    }
  });
  function toggleHeroDetails() {
    if (!heroExpanded) heroDetailsMod ??= import('./today/HeroDetails.svelte');
    heroExpanded = !heroExpanded;
  }
  const eligibleKey = $derived(`${date}|${filter}|${floorOnly}|${ranked.map(({ id }) => id).join(',')}`);
  let lastEligibleKey = '';
  $effect(() => {
    if (eligibleKey !== lastEligibleKey) {
      lastEligibleKey = eligibleKey;
      cycleIndex = 0;
    }
  });
  const otherDays = $derived(weekDates(date).filter((day) => day !== date && hasTasks(day)));

  function hasTasks(day: IsoDate): boolean {
    const rows = visibleToday(filtered, completions, day);
    return rows.pending.length + rows.completed.length > 0;
  }
</script>

<div class="today-view">
  <TodayHeader {date} {today} {onselect} {onadd} {onfreefocus} {onsettings} {busy} />
  <WeekMonth {date} {today} {onselect} {hasTasks} />

  {#if all.length > 0 || (date === today && focusGoal > 0)}
    <section class={['hero', { complete: floorComplete }]} aria-label="نمای سریع امروز">
      <div class="hero-top">
        <div class="hero-copy">
          <strong>{formatDuration(done)} <small>انجام‌شده</small></strong>
          <span class="denom">{total > 0 ? `از ${toPersianDigits(total)} دقیقه برنامه` : 'بدون برنامه'}</span>
        </div>
        <div class="progress-badge" role="progressbar" aria-label="پیشرفت وظایف" aria-valuenow={Math.round(ratio * 100)}>
          {#if ratio >= 1}
            <Icon name="check-circle" size={26} />
          {:else}
            <svg viewBox="0 0 52 52" aria-hidden="true">
              <circle class="track" cx="26" cy="26" r="21" pathLength="100" />
              <circle class="value" cx="26" cy="26" r="21" pathLength="100" stroke-dasharray={`${ratio * 100} 100`} />
            </svg>
            <span class="pct">{toPersianDigits(Math.round(ratio * 100))}٪</span>
          {/if}
        </div>
      </div>

      <div class="wavy-track" aria-hidden="true">
        {#if ratio > 0}
          <div class="wavy-fill" style:inline-size={`${ratio * 100}%`}>
            <svg class={ratio >= 1 ? 'wavy-svg is-done' : 'wavy-svg'} viewBox="0 0 400 12" preserveAspectRatio="xMinYMid slice">
              <path d="M0 6 Q 10 1, 20 6 T 40 6 T 60 6 T 80 6 T 100 6 T 120 6 T 140 6 T 160 6 T 180 6 T 200 6 T 220 6 T 240 6 T 260 6 T 280 6 T 300 6 T 320 6 T 340 6 T 360 6 T 380 6 T 400 6" />
            </svg>
          </div>
        {/if}
        {#if ratio < 1}
          <span class="wavy-remainder" style:inset-inline-start={ratio > 0 ? `calc(${ratio * 100}% + 4px)` : '0'}></span>
        {/if}
      </div>

      <div class="hero-meta">
        {#if floor.length > 0}
          <span class="fact-chip">ضروری‌ها: {toPersianDigits(floorDone)} / {toPersianDigits(floor.length)}</span>
        {/if}
        {#if date === today && focusGoal > 0}
          <span class="fact-chip">تمرکز امروز · {toPersianDigits(focusDone)} از {toPersianDigits(focusGoal)} دقیقه</span>
        {/if}
        <button class="hero-chip details-toggle" type="button" aria-expanded={heroExpanded} aria-controls="hero-details-region"
          onclick={toggleHeroDetails}>
          <span>جزئیات روز</span>
          <Icon name={heroExpanded ? 'expand-less' : 'expand-more'} size={16} />
        </button>
      </div>

      <div class="hero-actions">
        <button class="hero-chip shield" type="button" aria-pressed={floorOnly}
          onclick={() => { shield = !floorOnly; }}>
          <Icon name="shield" size={16} />
          <span>فقط ضروری‌ها</span>
        </button>
        <button class="hero-chip" type="button" onclick={(event) => onstory?.(date, event.currentTarget)}>
          <Icon name="sparkles" size={16} />
          <span>داستان روز</span>
        </button>

      </div>

      {#if heroExpanded && heroDetailsMod}
        {#await heroDetailsMod then { default: HeroDetails }}
          <HeroDetails rows={all} subjects={groups} loggedMinutes={loggedFocusMinutes(app.sessions, date)} />
        {:catch}
          <p class="details-err" role="alert">
            جزئیات باز نشد.
            <button type="button" onclick={() => { heroDetailsMod = import('./today/HeroDetails.svelte'); }}>تلاش دوباره</button>
          </p>
        {/await}
      {/if}
    </section>
  {/if}

  {#if next && !focusMinimized}
    <section class="next-card">
      <div class="steps" aria-hidden="true"></div>
      <div class="next-row">
        <div class="next-copy">
          <h3>قدم بعدی</h3>
          <p class="next-title">{bidiIsolate(next.title)}</p>
          <p class="next-meta">
            <bdi>{nextGroup}</bdi> · {formatDuration(next.estimatedMinutes)}{#if next.scheduledTime} · {toPersianDigits(next.scheduledTime)}{/if}
          </p>
        </div>
        <div class="next-actions">
          {#if ranked.length >= 2}
            <button type="button" class="cycle-btn" aria-label="عوض کن" disabled={busy}
              onclick={() => { cycleIndex = (cycleIndex + 1) % ranked.length; }}>
              <Icon name="repeat" size={20} />
            </button>
          {/if}
          {#if onfocus}
            <button type="button" class="play-btn" aria-label="شروع تمرکز" disabled={busy}
              onclick={(event) => onfocus(next, date, event.currentTarget)}>
              <Icon name="play" size={24} />
            </button>
          {/if}
        </div>
      </div>
    </section>
  {/if}

  <div class="filter-bar">
    <label class="sr-filter">
      <span class="filter-label">فیلتر گروه</span>
      <select value={filter} onchange={(event) => { group = event.currentTarget.value; }}>
        <option value="">همه گروه‌ها</option>
        {#each groups as entry (entry.id)}<option value={entry.id}>{entry.name}</option>{/each}
      </select>
    </label>
    {#if onai}
      <button type="button" class="ai-chip" aria-label="دستیار هوش مصنوعی" onclick={(event) => onai(event.currentTarget)}>
        <Icon name="sparkles" size={16} />
        <span>دستیار</span>
      </button>
    {/if}
  </div>

  <TodayAgenda {pending} {completed} {busy} {ontoggle} {onedit} {onrowaction} {onadd} {onselect}
    shield={floorOnly} hasItems={all.length > 0} {filteredEmpty}
    zeroEssentials={floorOnly && all.length > 0 && floor.length === 0}
    onclearFilter={() => { group = ''; }} onshowAll={() => { shield = false; }} {otherDays} />

  <GoalCountdown {today} />
  <details class="manage-disclosure">
    <summary>مدیریت</summary>
    <div class="manage-body">
      <button class="shell-action" type="button" onclick={(event) => ongoals(event.currentTarget)}>مدیریت هدف‌ها</button>
      <button class="manage-btn" type="button" onclick={(event) => ongroups(event.currentTarget)}>
        <Icon name="workspaces" size={16} />
        <span>مدیریت گروه‌ها</span>
      </button>
    </div>
  </details>
</div>

<style>
  .today-view {
    display: grid;
    gap: 10px;
  }
  .today-view::before {
    content: '';
    position: fixed;
    z-index: -1;
    inset: 0;
    pointer-events: none;
    background:
      radial-gradient(circle at 22% 5%, color-mix(in srgb, var(--md-primary-container) 44%, transparent) 0%, color-mix(in srgb, var(--md-primary-container) 16%, transparent) 46%, transparent 90%),
      radial-gradient(circle at 88% 18%, color-mix(in srgb, var(--md-secondary-container) 30%, transparent) 0%, color-mix(in srgb, var(--md-secondary-container) 8%, transparent) 55%, transparent 100%),
      radial-gradient(circle at 55% 0%, color-mix(in srgb, var(--md-tertiary-container) 20%, transparent) 0%, transparent 65%);
  }
  :global([data-oled='true']) .today-view::before { display: none; }
  .manage-disclosure {
    border-radius: var(--radius-card);
    background: var(--md-surface-container-low);
    padding: 4px 12px;
  }
  .manage-disclosure summary {
    min-block-size: var(--target-min);
    align-content: center;
    font: var(--type-label-l);
    color: var(--md-on-surface-variant);
    cursor: pointer;
  }
  .manage-body {
    display: grid;
    gap: 8px;
    padding-block: 8px 12px;
  }
  .filter-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
  .ai-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: var(--target-min);
    padding-inline: 14px;
    border: 0;
    border-radius: 999px;
    background: var(--md-primary-container);
    color: var(--md-on-primary-container);
    font: var(--type-label-l);
    cursor: pointer;
    transition: transform 120ms ease;
  }
  .ai-chip:active { transform: scale(0.97); }
  .sr-filter { display: inline-flex; align-items: center; gap: 8px; min-inline-size: 0; }
  .filter-label { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
  .sr-filter select {
    min-block-size: var(--target-min);
    max-inline-size: 100%;
    padding-inline: 14px;
    border-radius: 999px;
    background: var(--md-surface-container);
    font: var(--type-label-l);
  }
  .manage-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: var(--target-min);
    padding-inline: 14px;
    border: 0;
    border-radius: 999px;
    background: var(--md-surface-container);
    color: var(--md-on-surface-variant);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .hero {
    display: grid;
    gap: 6px;
    padding: 10px 16px;
    border-radius: var(--radius-hero);
    background: linear-gradient(135deg, var(--md-primary-container), color-mix(in srgb, var(--md-primary-container) 70%, var(--md-surface-container-low)));
    color: var(--md-on-primary-container);
  }
  .hero.complete {
    background: linear-gradient(135deg, var(--md-secondary-container), color-mix(in srgb, var(--md-secondary-container) 75%, var(--md-surface-container-low)));
    color: var(--md-on-secondary-container);
  }
  .hero-top { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
  .hero-copy { display: grid; gap: 2px; flex: 1; min-inline-size: 0; }
  .hero-copy small { font: var(--type-label-l); }
  .hero-copy strong { font: var(--type-headline-l); line-height: 1.25; }
  .hero-copy .denom { font: var(--type-body-l); opacity: 0.72; }
  .progress-badge {
    display: grid;
    place-items: center;
    flex: none;
    inline-size: 60px;
    block-size: 60px;
    border-radius: 20px;
    background: color-mix(in srgb, var(--md-surface) 38%, transparent);
    color: var(--md-primary);
  }
  .progress-badge > * { grid-area: 1 / 1; }
  .progress-badge svg { inline-size: 52px; block-size: 52px; rotate: -90deg; }
  .pct { font: var(--type-label-m); font-weight: 700; color: var(--md-on-primary-container); }
  circle { fill: none; stroke-width: 4.5; }
  .track { stroke: color-mix(in srgb, var(--md-on-primary-container) 20%, transparent); }
  .value { stroke: var(--md-primary); stroke-linecap: round; }
  .wavy-track {
    position: relative;
    block-size: 12px;
    background: transparent;
  }
  .wavy-fill {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    overflow: hidden;
  }
  .wavy-remainder {
    position: absolute;
    inset-block-start: 5px;
    inset-inline-end: 0;
    block-size: 2px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--md-on-primary-container) 24%, transparent);
  }
  .wavy-svg {
    inline-size: 400px;
    block-size: 12px;
    display: block;
    fill: none;
    stroke: var(--md-primary);
    stroke-width: 3;
    stroke-linecap: round;
    animation: wave-slide 4s linear infinite;
  }
  .wavy-svg.is-done { animation: none; }
  :global([data-calm-motion='true']) .wavy-svg { animation: none; }
  @keyframes wave-slide {
    from { transform: translateX(0); }
    to { transform: translateX(40px); }
  }
  .details-err { margin: 0; font: var(--type-body-s); display: flex; align-items: center; gap: 8px; }
  .details-err button { min-block-size: 36px; padding-inline: 12px; border: 1px solid currentColor; border-radius: 999px; background: transparent; color: inherit; }
  .hero-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
  .details-toggle { margin-inline-start: auto; }
  .hero-meta:empty { display: none; }
  .fact-chip {
    padding: 3px 10px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--md-surface) 36%, transparent);
    font: var(--type-label-m);
  }
  .hero-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .hero-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-block-size: var(--target-min);
    padding-inline: 14px;
    border: 0;
    border-radius: 999px;
    background: color-mix(in srgb, var(--md-surface) 45%, transparent);
    color: var(--md-on-primary-container);
    font: var(--type-label-l);
    cursor: pointer;
  }
  .shield[aria-pressed='true'] {
    background: var(--md-primary);
    color: var(--md-on-primary);
  }
  .next-card {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    padding: 16px 14px 14px 18px;
    border-radius: var(--radius-card);
    background: var(--md-surface-container-high);
  }
  .next-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .next-copy { display: grid; gap: 2px; min-inline-size: 0; flex: 1; }
  .next-title { font: var(--type-title-l); color: var(--md-on-surface); }
  .next-meta { font: var(--type-body-m); color: var(--md-on-surface-variant); }
  .next-actions { display: flex; align-items: center; gap: 8px; flex: none; }
  .cycle-btn, .play-btn {
    display: grid;
    place-items: center;
    inline-size: 48px;
    block-size: 48px;
    border: 0;
    border-radius: 50%;
    cursor: pointer;
  }
  .cycle-btn { background: var(--md-surface-container); color: var(--md-on-surface-variant); }
  .play-btn { background: var(--md-primary); color: var(--md-on-primary); box-shadow: 0 2px 6px rgb(0 0 0 / 0.18); }
  .next-card .steps {
    position: absolute;
    z-index: -1;
    inset-block-start: 0;
    inset-inline: 45% 0;
    opacity: 0.12;
  }
  h3, p { margin: 0; overflow-wrap: anywhere; }
  h3 { color: var(--md-primary); font: var(--type-label-l); }
</style>
