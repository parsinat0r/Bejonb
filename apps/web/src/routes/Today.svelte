<script lang="ts">
  import { weekDates } from '../lib/domain/date/gregorian';
  import type { IsoDate, StudyItem } from '../lib/domain/model';
  import { toPersianDigits } from '../lib/domain/text/digits';
  import { formatDuration } from '../lib/domain/text/duration';
  import { bidiIsolate } from '../lib/domain/text/bidi';
  import GoalCountdown from './today/GoalCountdown.svelte';
  import { activeSubjects } from '../lib/domain/engine/goal-selectors';
  import { loggedFocusMinutes } from '../lib/domain/engine/focus-goal';
  import { effectiveAgendaItems } from '../lib/domain/engine/plan-projection';
  import { app } from '../lib/state/app.svelte';
  import { openOverlay } from '../lib/state/navigation.svelte';
  import TodayHeader from './today/TodayHeader.svelte';
  import WeekMonth from './today/WeekMonth.svelte';
  import TodayAgenda from './today/TodayAgenda.svelte';
  import { todayRankedItems, visibleToday } from './today/today-selectors';
  import type { TodayOccurrence } from './today/today-selectors';

  let { date, today, busy, onselect, onadd, onedit, ontoggle, onrowaction, ongroups, ongoals, onfocus, onfreefocus }: {
    date: IsoDate; today: IsoDate; busy: boolean;
    onselect: (date: IsoDate) => void; onadd: (trigger: HTMLElement) => void;
    onedit: (trigger: HTMLElement, item: StudyItem) => void;
    onrowaction: (kind: 'delete' | 'snooze', row: TodayOccurrence, trigger: HTMLElement) => void;
    ongroups: (trigger: HTMLElement) => void;
    ongoals: (trigger: HTMLElement) => void;
    ontoggle: (row: TodayOccurrence) => void;
    onfocus?: (item: StudyItem, date: IsoDate, trigger: HTMLElement) => void;
    onfreefocus?: (trigger: HTMLElement) => void;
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
  <TodayHeader {date} {today} {onselect} {onadd} {onfreefocus} {busy} />
  <WeekMonth {date} {today} {onselect} {hasTasks} />

  {#if all.length > 0 || (date === today && focusGoal > 0)}
    <section class="hero" aria-label="نمای سریع امروز">
      <div class="progress-ring" role="progressbar" aria-label="پیشرفت وظایف" aria-valuenow={Math.round(ratio * 100)}>
        <svg viewBox="0 0 52 52" aria-hidden="true">
          <circle class="track" cx="26" cy="26" r="22" pathLength="100" />
          <circle class="value" cx="26" cy="26" r="22" pathLength="100" stroke-dasharray={`${ratio * 100} 100`} />
        </svg>
        <span>{toPersianDigits(Math.round(ratio * 100))}٪</span>
      </div>
      <div class="hero-copy">
        <strong>{formatDuration(done)}</strong>
        <span>از {formatDuration(total)}</span>
        {#if floor.length > 0}
          <span>ضروری‌ها: {toPersianDigits(floorDone)} / {toPersianDigits(floor.length)}</span>
        {/if}
        {#if date === today && focusGoal > 0}
          <span>تمرکز امروز · {toPersianDigits(focusDone)} از {toPersianDigits(focusGoal)} دقیقه</span>
        {/if}
      </div>
      <button class="shell-action shield" type="button" aria-pressed={floorOnly}
        onclick={() => { shield = !floorOnly; }}>فقط ضروری‌ها</button>
      <button class="shell-action" type="button" onclick={() => openOverlay('story')}>داستان روز</button>
    </section>
  {/if}

  {#if next}
    <section class="next-card">
      <div class="steps" role="img" aria-label="نقش گام‌های حرکت"></div>
      <div class="next-copy">
        <h3>قدم بعدی</h3>
        <p>{bidiIsolate(next.title)}</p>
      </div>
      <div class="next-actions">
        {#if onfocus}
          <button type="button" class="shell-action" disabled={busy}
            onclick={(event) => onfocus(next, date, event.currentTarget)}>شروع تمرکز</button>
        {/if}
        {#if ranked.length >= 2}
          <button type="button" class="shell-action" disabled={busy}
            onclick={() => { cycleIndex = (cycleIndex + 1) % ranked.length; }}>عوض کن</button>
        {/if}
      </div>
    </section>
  {/if}

  <div class="management">
    <GoalCountdown {today} onopen={ongoals} />
    <div>
      <label class="sr-filter">فیلتر گروه
        <select value={filter} onchange={(event) => { group = event.currentTarget.value; }}>
          <option value="">همه گروه‌ها</option>
          {#each groups as entry (entry.id)}<option value={entry.id}>{entry.name}</option>{/each}
        </select>
      </label>
      <button class="shell-action" type="button" onclick={(event) => ongroups(event.currentTarget)}>مدیریت گروه‌ها</button>
    </div>
  </div>

  <TodayAgenda {pending} {completed} {busy} {ontoggle} {onedit} {onrowaction} {onadd} {onselect}
    shield={floorOnly} hasItems={all.length > 0} {filteredEmpty}
    zeroEssentials={floorOnly && all.length > 0 && floor.length === 0}
    onclearFilter={() => { group = ''; }} onshowAll={() => { shield = false; }} {otherDays} />
</div>

<style>
  .today-view {
    position: relative;
    isolation: isolate;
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
  .next-actions { display: flex; flex-wrap: wrap; gap: var(--space-1); }
  .next-copy { display: grid; gap: 0.1rem; min-inline-size: 0; flex: 1 0 100%; }
  .management { display:grid; gap:var(--space-2); min-inline-size:0; }
  .sr-filter { display:inline-flex; flex-wrap:wrap; align-items:center; gap:var(--space-2); }
  .sr-filter select { min-block-size:var(--target-min); max-inline-size:100%; }
  .hero {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3);
    border-radius: var(--radius-hero);
    background: radial-gradient(at 15% 0%, var(--md-primary-container), var(--md-surface-container-low) 70%);
  }
  .progress-ring {
    display: grid;
    place-items: center;
    flex: none;
    inline-size: 64px;
    block-size: 64px;
  }
  .progress-ring > * { grid-area: 1 / 1; }
  .progress-ring svg { inline-size: 100%; rotate: -90deg; }
  circle { fill: none; stroke-width: 4; }
  .track { stroke: var(--md-outline-variant); }
  .value { stroke: var(--md-primary); stroke-linecap: round; }
  .hero-copy { display: grid; flex: 1; min-inline-size: 0; }
  .hero-copy span { color: var(--md-on-surface-variant); }
  .shield[aria-pressed='true'] { background: var(--md-secondary-container); color: var(--md-on-secondary-container); }
  .next-card {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-card);
    background: var(--md-surface-container-high);
  }
  .next-card .steps {
    position: absolute;
    z-index: -1;
    inset-block-start: 0;
    inset-inline: 0;
    margin-inline: auto;
    opacity: 0.14;
  }
  h3, p { margin: 0; overflow-wrap: anywhere; }
  h3 { color: var(--md-primary); font-size: 0.95rem; }
</style>
