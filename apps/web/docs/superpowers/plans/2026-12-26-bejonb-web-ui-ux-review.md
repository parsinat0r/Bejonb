# Bejonb Web UI/UX review and implementation plan

> **For agentic workers** — Use the executing-plans skill if available. Work through U01–U12 one at a time. The checklist and file map below also work without skills.

**Goal** — Make it easy to see the next task, choose the right day, and finish a change confidently on an iPhone.

**Architecture** — Keep the existing shell, route owners, local selectors and shared Sheet. Fix geometry at its owner. Keep new detail surfaces in lazy routes and keep dates explicit across routes.

**Tech stack** — Svelte 5, strict TypeScript, Vite 7, Playwright WebKit, Vitest, Node 22 and pnpm 10.

**Spec** — [Web design §4.2](../specs/2026-12-23-bejonb-web-design.md#42-full-app-polish), [Phase A contract and acceptance criteria](2026-12-26-bejonb-polish-remediation-plan.md), [platform decisions](../../decisions/0001-platform.md). This is a follow-up design review at `5c6382f`. It leaves the [R18 gate](../../qa/M9.md#remediation-r18-local-evidence) open.

## Design verdict

The strongest screen is the running timer (18/20). One large number tells you where you are, one dominant button pauses it, and every secondary action has a name. Apply that hierarchy to Today and Plan. The biggest remaining cost is the space spent on controls before a person can see their work.

[Open the comparison gallery](/Users/parsosa/.codex/visualizations/2026/12/25/01a2af36-d26d-7942-a290-f016ef7898a4/remediation/index.html). Reviewed 58 VP24 and 56 local frames, bejonb light and dark, 390 × 844, entry `index-BB9-SIFx.js`. Numbers below refer to **local** frames. Case 23 is a VP24-only paint diagnostic. The gallery is local to the original machine. U01 reproduces the current views elsewhere.

| Evidence | What works | What still gets in the way |
|---|---|---|
| 01–03, 19, 22, 24–25 | Compact date header, direct assistant, clear empty CTA, recognizable walking artwork | In 02 the first row starts near y=687. In 19/24 the mini timer starts near y=695 and covers the row. The next-task Play button stays visually prominent during a session. |
| 04, 06, 16–17, 27, 29 | Pinned Start and compact completion are improvements | In 04 a chip is cut off on the left with roughly 250 px blank below. In 29 a similarly large gap separates the proposed move and Apply. |
| 05–09, 28 | Calendar has a Today anchor. Plan now has a real month and named lanes | Tiny alternate dates, unlabelled load tracks, crowded controls and lane actions separated from their tasks slow scanning. |
| 10–12 | Review question and answer now paint. The reveal action is clear | Four grades show the same interval for this card. One grade looks preselected. The surrounding shell still offers unrelated actions. |
| 13–14 | All-group total is labelled and Story is reachable | The week switch sits above a total that does not change with it. Heatmap has no visible dates. The poster shrinks to 280 px. |
| 15–17 | Seven settings sections scan well. Timer Start is easy to find | Repeated headings consume space. The assistant presents two text boxes before explaining the external copy-and-return step. |
| 18–22, 24–27 | Timer, early-finish and discard paths are visually distinct | Preserve these states while fixing mini mode. Screenshots cannot verify audio, focus restoration or timing. |

**Evidence limits** — The table describes visible states. U02, U03 and U08 also use source inspection. Suspected collisions, keyboard behavior and mis-taps require reproduction. No new contrast failure, lost data or inaccessible scroll endpoint is asserted from a still. Proposed spacing and copy below are design decisions to validate.

## Global constraints and execution

- Start in `apps/web/`. Read both AGENTS files, [STATE](../../progress/STATE.md), the linked spec and R01–R18 rules. Run `git status -sb && git log -5 --oneline`. Use a feature branch. Preserve unrelated work. Web only. No deployment, push, tag, Android changes, dependency additions, telemetry or backup/schema changes.
- This queue starts when assigned. Record the U cursor separately from R18. Keep the existing cold-load investigation, R16/R17 follow-ups and physical acceptance requirements in STATE. Avoid growing the entry bundle. At review it measured 57.97 kB against 57.95 allocated and 58 hard. Keep initial CSS ≤15 kB and all existing lazy and total gates.
- Preserve Estedad, local theme roles, RTL Saturday first, «تو», «وظیفه», «گروه», Persian quantities, isolated mixed runs and ASCII Gregorian dates. Use 48 × 48 CSS px effective targets, visible focus, native scroll, safe insets and single-modal history. Keep instant reduced motion and current sheet spring. No smaller text to force a fit.
- Paths below use **R** = `src/routes/`, **L** = `src/lib/`, **E** = `tests/e2e/`. Components end in `.svelte`. E names expand to `tests/e2e/NAME.spec.ts`. Edit existing files unless marked new. Tests belong in the listed specs.
- For each task first reproduce the named failure with the given fixture. Add a failing assertion, run it against a fresh build, then make the smallest change and rerun. Use image review for subjective choices. If already fixed, record the passing evidence and skip redundant changes. After each task run the checks below, update STATE with command, result and next U step, tick only verified boxes and commit the named files plus docs locally. Suggested subject is the U heading. Keep failures open.

```sh
# Run in apps/web. Use the existing browser cache if present.
if test -d /private/tmp/bejonb-playwright-2413; then
  export PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413
fi
web_review_check() {
  pnpm check && TZ=Asia/Tehran pnpm test && pnpm build && pnpm size &&
    pnpm test:e2e --project=webkit-iphone --workers=1 --retries=0 "$@"
}
web_review_check tests/e2e/remediation-ledger.spec.ts
```

For later steps pass each listed E path to the same function. The preview serves dist, so rebuild before every browser run. Stop stale local preview servers owned by this work before changing candidates. Preserve all existing scenarios and use isolated fixture storage only.

## Ordered work

P0 covers wrong-day actions and obstructed controls. P1 covers discovery and readability. P2 covers hierarchy and clarity.

### U01 · Establish comparable evidence

- [x] Run the command above before editing. Use E/remediation-ledger and E/fixtures/visual-parity.ts. Preserve `test-results/visual-parity/` outside the test output before rerunning. Record commit, entry hash, viewport, local clock, theme and active layers. Require 28 local states per theme.
- [x] Reuse `seedVpPage(page, buildRichSnapshot())` at 24 Dec 2026 09:30 Tehran. Keep the three 30-minute tasks, one 20-minute overdue item, one due card and 30 logged minutes. In E/remediation-ledger add geometry checks at the corresponding capture calls in U02–U11. Add this helper in new `tests/e2e/fixtures/visible-target.ts` with its first consumer.

```ts
import { expect, type Locator } from '@playwright/test';

export async function visibleTarget(target: Locator) {
  await expect(target).toBeInViewport({ ratio: 1 });
  await expect.poll(() => target.evaluate(el => {
    const r = el.getBoundingClientRect();
    const points = [[0.5, 0.5], [0.25, 0.5], [0.75, 0.5]];
    return r.width >= 48 && r.height >= 48 && points.every(([x, y]) =>
      el.contains(document.elementFromPoint(r.left + x*r.width, r.top + y*r.height)));
  })).toBe(true);
}
```

Baseline verified on `5e45a06`: 468 unit tests and 4 WebKit ledger cases passed, with 28 captures per theme. The geometry helper ships with its first consumer in U03.

Use direct interactive targets after settlement, before any action that auto-scrolls. Check whole-row bounds separately. The helper samples three points and cannot prove complete visibility.

### U02 · P0 · Bind Story and Add to the right date (13–14, R15)

**Files** — `src/App.svelte`, R/Today, R/analytics/Analytics, R/today/StudyStoryOverlay, L/state/analytics-view.svelte.ts, L/story/story-data.ts. E/story, analytics, w10-local-dates.

- [x] Select a historical Today date, open Analytics, move to a different past week, then open Story. Assert the visible date and exported data match that week's end. Close and tap the Analytics FAB. Its draft must use the current local day. App currently passes `todayActions.selectedDate` to Story and falls through to the same default in Add.
- [x] Offer a labelled day choice from Analytics. Default to `analyticsView.weekEnd > analyticsView.today ? analyticsView.today : analyticsView.weekEnd` for local ISO dates. Today supplies its selected date. Capture chosen date and trigger before opening the lazy overlay. Keep them through retry and restore the trigger on exit. Give Analytics its own Add branch using local today. Preserve Calendar and Plan selections.
- [x] Compare both Story entry points on one date with a moved occurrence, shield enabled, 95 logged and 30 completed estimate minutes. Use the effective unfiltered day projection. Verify separate labels, zero plan, midnight while open and cancel without sharing. Never infer scope from the previously active tab.

### U03 · P0 · Keep task actions reachable above persistent controls (02–03, 07–09, 13, 19, 24, 28, R04–05)

**Files** — `src/app.css`, `src/App.svelte`, L/ui/Dock, L/ui/UndoSnackbar, R/Today, R/focus/FocusMiniBar, R/plan/BatchBar. E/focus, navigation, backlog-batch, remediation-ledger.

- [x] At 19 and 24, before scrolling, run `await visibleTarget(page.locator('[data-today-row] .completion').first())`. Measure row bottom against `.mini-bar` top. Also minimize Focus, select tasks in Plan and trigger Undo. Batch and Undo share the same bottom offset in source. Record which combinations actually coexist.
- [x] Give the shell one bottom stack geometry. Use the existing dock inset once, then dock, mini, batch and Undo in that order upward, with 8 px gaps only between visible layers. Measure wrapping bars on resize or use intrinsic layout. Reserve the occupied height for both end padding and scroll padding. Keep dock auto-hide independent of session visibility. Never hide time-limited Undo behind a bar.
- [x] End padding alone cannot change the first frame. Pass minimized state from the existing lazy Focus owner to Today without an eager import. In mini mode collapse the redundant next-task play banner into a compact task link or replace it with the active task summary. Keep access to the pending task and the single restore action. Preserve free Focus versus task-bound identity. Avoid a second start affordance during a live session.
- [x] At 390 × 844 the first complete pending row ends ≥8 px above the mini bar at rest. At 320 and enlarged text scroll to the final control and check it remains operable. Test both FAB sides, tab switches, pause, Back, cancel, Undo and keyboard focus. Preserve the running timer and audio lifecycle.

### U04 · P1 · Fit short sheets to their content (04, 06, 17, 27, 29, R13–14)

**Files** — L/ui/Sheet, L/ui/sheet-model.ts, R/plan/BacklogSheet, R/calendar/DaySheet, R/focus/PomodoroLauncher. E/sheet-gesture, backlog-batch, calendar, focus. Unit `tests/unit/sheet-model.test.ts`.

- [x] In 29 measure the last proposal bottom to the summary top. Target 12–32 px for one proposal. Add a long list and assert Apply remains visible while only the body scrolls. Compare with 27, whose short confirmation is already compact.
- [x] Sheet currently assigns its maximum as its height. Introduce opt-in content fitting for short lists and the editor. Start with `block-size: auto; max-block-size: var(--sheet-height); grid-template-rows: auto minmax(0, 1fr) auto` on a three-region panel grouping handle and header. Keep the existing viewport cap. Derive half-open translation and drag bounds from the measured panel, including after keyboard, orientation or content changes. Keep long sheets and pinned Start stable.
- [x] In 29 replace repeated subtraction/addition prose with «انتقال از ۲ دی به ۳ دی · ۲۰ دقیقه» using actual dates and duration. Keep reason, scope, exclusions, capacity impact and selected total visible. Give «انتخاب همه» 48 px height. Verify zero selected disables Apply, one change applies once, Undo restores the original date, and interrupted drag never loses selection.

### U05 · P1 · Make task fields discoverable (04, R14)

**Files** — R/today/TaskEditorSheet, DateTimeFields and RecurrenceEditor in the same folder. E/quick-add, w20-editor-draft, w21-recurrence-end, repeat-task.

- [x] With a blank draft assert `await expect.poll(() => editor.locator('.fields').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)`. Repeat for `.chips` after typing a parsed title. The current nowrap strip hides priority and repeat.
- [x] Apply `.chips, .fields { flex-wrap: wrap; overflow: visible }` and constrain each chip to the container. Keep date, time and duration first. Add one visible «جزئیات» disclosure summarizing actual priority and repeat, e.g. «اولویت ۲ · هر هفته». Expand inline into existing pickers. A parsed suggestion must have exactly one editing path and retain remove/reapply. Keep a persistent title label after typing and retain the group and Save footer.
- [x] Exercise P1–P4, manual override, repeat end, dirty close, save failure, long note and restored draft. At 320, 390 and 200% reach every field without sideways exploration. With keyboard open, scroll the active field above the footer and save a title-only task.

### U06 · P1 · Make Today about the next task (01–03, 22, 25, R05–08)

**Files** — R/Today, R/today/TodayHeader, R/today/TodayAgenda, R/today/TaskRow, R/today/HeroDetails. E/today, w18-today-states, w19-task-row-notes, remediation-ledger.

- [x] At 390 measure `.hero` height and count whole pending rows above the resting dock in 02. Current hero is about 271 px. Aim for ≤210 px and two whole standard rows with the supplied fixture. Treat long labels, active countdown and expanded details as content that may grow.
- [x] Label the large value «۳۰ دقیقه انجام‌شده» and the denominator «از ۹۰ دقیقه برنامه». Distinguish estimate from logged time in details. Move «جزئیات روز» beside the essentials summary on one line, keep Shield and Story as separate controls beneath. Use a single aligned action row if all three labels fit. Retain the ring, wave and 48 px targets. Recover extra space from header gaps before touching task content.
- [x] Keep the walking artwork behind the action side with a quieter text area. Add a visible disclosure chevron to «مدیریت». Keep the empty CTA in 01 and the direct group filter and assistant. Verify task metadata including P1 and times in RTL, shield, no plan, all done, group-filter empty and day change. Recheck U03 in both themes.

### U07 · P1 · Make both month views readable and tappable (05–08, R09–11)

**Files** — R/calendar/MonthGrid, R/calendar/CalendarHeader, R/calendar/DaySheet, R/plan/PlanCalendar, R/plan/PlanDayHeader, R/today/WeekStrip. E/calendar, w12-calendar-a11y, plan, w10-local-dates.

- [x] Measure `[data-date]` inside Calendar and `[data-plan-day]` in Plan. A 358 px card minus 30 px padding/border and six 4 px gaps leaves about 43.4 px per Calendar day. Check first, middle and last dated targets with U01. Verify keyboard focus and disjoint hit regions.
- [x] At 390 use seven equal columns with zero horizontal gaps and ≤10 px combined inset per side on a 358 px card. Draw inset selection backgrounds inside the full buttons. Below 336 px **after** insets and gaps, or if enlarged text collides, use labelled week groups with full-width day rows. Keep Saturday first, selected fill, distinct Today outline, holiday and occasion markers. Give the primary date visual priority and keep all three dates readable in the selected summary. Render «خروجی» followed by an LTR `.ics` span.
- [x] In Plan suppress empty decorative load lines on zero-work days. Distinguish closed and over-capacity days in text or symbol with a key. Extend each accessible name from date/count to planned, cap and excess. Preserve filtered count versus whole-day load. Verify RTL arrows, one tab stop per grid, cross-month selection, leap month, DaySheet return, actual Add date and the existing 30-date fixture.

### U08 · P1 · Give Analytics visible time ranges and usable day detail (13–14, R15)

**Files** — R/analytics/Analytics, R/analytics/ActivityHeatmap, R/analytics/FocusRhythm, R/today/StudyStoryOverlay. E/analytics, story, bidi-preview.

- [x] Measure `.nav-disc` and `[data-heat-date]`. Source uses 36 px arrows and 18 px heat rows. Change weeks and verify the all-group total stays stable while the seven-day panel and eight-week bounds update.
- [x] Keep «همه وظایف گروه‌ها» with its total. Place week navigation next to «تمرکز ثبت‌شده در این ۷ روز» with explicit start and end dates and 48 px buttons. Label the heatmap's first and last week and weekday direction. Keep a short low/high key. Move scoring thresholds under «امتیاز چطور حساب می‌شه؟» with isolated numbers.
- [x] Eight columns of 48 px cannot fit inside this card. Render a noninteractive overview plus «جزئیات روزها» with an inline, week-selectable list of seven 48 px rows. Each reports date, completed count, minutes and level. Preserve access to every date, distinguish future from zero, and retain the current day when switching detail visibility. Replace direct cell interaction tests with equivalent per-date checks. No tiny buttons behind the overview.
- [x] Let the Story preview expand within the same overlay, with labelled collapse, readable equivalent text, pinned actions and restored focus. Keep the poster's chosen colors in dark mode. Verify all styles, one Back owner, one share request and a 1080 × 1440 PNG. Recheck U02.

### U09 · P2 · Separate planning choices from work (07–09, 28–29, R10–13)

**Files** — R/plan/Plan, PlanToolbar, PlanDayHeader, PlanBoard and PlanList in the same folder. E/plan, w24-board-inbox, backlog-batch.

- [x] Measure the combined mode/date/range block at 390 (≤220 px). In 09 and 28 inspect the distance from each «شروع» to its own card versus the following card. Check how a user distinguishes the two plus actions in 07 when the selected day changes.
- [x] Keep mode first, then date/group, then applicable range. Show «قدم بعدی» as the lead action. Use a neutral secondary surface for «ساماندهی» with a compact overdue count. Reserve error emphasis for actual overload. Keep all-group scope visible, and label the day Add with its date. Keep the lane action inside its own task boundary with a task-specific accessible name. Retain the full 48 px hit area.
- [x] Verify first task above dock in List and Board, current-day agenda below Month, saved range on return, long group, empty lane, Inbox scheduling, Start and Undo. Confirm the day Add and FAB use the intended dates. Recheck triage with a filtered group.

### U10 · P2 · Make grading a deliberate choice (10–12, 23 diagnostic)

**Files** — R/plan/ReviewMode, R/plan/ReviewSession. E/review, review-photo, plan, remediation-ledger.

- [x] Reveal the fixture answer. Confirm all four labels and their scheduler-derived intervals. In 12 «خوب» has the strongest fill before the user chooses. Equal intervals can be correct. Never change scheduling to manufacture differences.
- [x] Add «یادآوری چطور بود؟» above the grades. Give unchecked grades equal visual weight and keep their text labels. Use four equal columns when they fit and two by two at narrow widths or large type. Preserve RTL order. Keep the question legible beside the answer, and «بستن جلسه» secondary. For long cards ensure a focused reveal or grade scrolls clear of the dock.
- [x] Verify no grade commits on reveal, one commit per tap, failure retries the same card and photo/long answer stays readable. Retain the painted-pixel regression. Check exit and tab return without accidental grading.

### U11 · P2 · Remove duplicate instructions and clarify the assistant (15–18, 20–22, 25–27, R14)

**Files** — `src/App.svelte`, R/settings/SettingsOverlay, R/focus/PomodoroLauncher, R/ai/AiAssistantSheet, R/ai/ZeroKeyPanel. E/settings, ai, focus, focus-media, sheet-gesture.

- [x] Count visible headings named «تنظیمات» across the shell and body. Keep one heading with the emblem, one short supporting line, Back and all seven sections. In 17 retain «شروع تمرکز» and replace «شروع جلسه تمرکز» with the task or free-session label and rounds/net work. Do not duplicate the task chip.
- [x] In 16 make «بدون کلید» a guided two-step flow. Use «۱. درخواستت رو بنویس» and «۲. پاسخ رو اینجا بچسبون». Explain «دستور رو کپی کن، توی دستیار دلخواهت بفرست و پاسخ رو اینجا بچسبون.» Keep paste available without a successful clipboard write. Style fields with local surface and outline roles in both themes. Isolate JSON, retain user input on errors and keep review separate from applying proposals.
- [x] Test clipboard denial, invalid input, valid paste, cancel and retry with no automatic network request. Verify Settings replay and return, keyboard access, launcher Start before scroll, classic and single timers, media stop, early save, discard and compact completion. Preserve the visual hierarchy of 18/20.

### U12 · Acceptance and handoff

- [x] Run the following in order. Retain all 468 unit and 119 WebKit scenarios from this checkpoint plus new coverage. Review changed assertions, disabled tests and unexpected console errors. Preserve logs and the new capture folder before another browser run.

```sh
pnpm check && TZ=Asia/Tehran pnpm test && TZ=UTC pnpm test &&
  pnpm build && pnpm size &&
  pnpm test:e2e --project=webkit-iphone --workers=1 --retries=0
git diff --check
```

- [ ] Compare every case to U01 in both themes at 390 × 844. Repeat affected flows at 320 × 568, 430 × 932, landscape and 200% text. Check left/right FAB, safe areas, keyboard, reduced motion, offline reload and Back. Record issue, expected outcome, observed geometry, screenshot path and pass/fail for each U task in `docs/qa/M9.md`. A screenshot alone cannot establish operability.
- [ ] Repeat axe on four tabs and affected overlays in both schemes. Check VoiceOver order, focus return, normal text contrast ≥4.5:1 and meaningful control boundaries ≥3:1. Record unavailable physical checks as pending. Reprofile cold Today against 1.5 s LCP on the matching candidate. The earlier 1.96 s measurement remains unresolved until replaced by comparable evidence.
- [ ] Update STATE with commit, next command and remaining R18 gates. Keep matching-preview authorization, Safari traces, real installation and physical iPhone checks separate. Passing this review queue alone does not close Phase A.
