# Bejonb Web — Live State (cross-model / cross-harness handoff)

> Any agent resuming the project: read `AGENTS.md`, this file, then the plan's first unchecked box.
> Keep this file current at every task boundary and before ending a turn.

- **Updated:** 2026-12-26 (Asia/Tehran)
- **Current milestone:** Remediation Phase A, R18 exit gate. The existing Cloudflare branch preview still contains VP24.
- **Resume point:** Antigravity's last commit was `8740281` (R17). The PWA config test for early install event capture was left in the worktree. History contains R01–R17 implementation commits. Their presence does not establish full plan acceptance.
- **Current task:** R18 automated WebKit verification passed at `d5eb4b1`. The candidate passed 119/119 cases without retries, retaining all 108 baseline case names. Both unit runs passed 468/468, type checking passed, and the build and size gates passed. See [R18 local evidence](../qa/M9.md#remediation-r18-local-evidence).
- **Next action:** Profile cold Today on the checkpointed source. The local simulated slow-4G LCP was 1.96 s against 1.5 s, and the 57.97 kB initial JS passes the 58 kB gate while exceeding the 57.95 kB engineering allocation. After resolving the performance gap, rerun `pnpm check && TZ=Asia/Tehran pnpm test && TZ=UTC pnpm test && pnpm build && pnpm size && PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e --project=webkit-iphone --workers=1 --retries=0` from `apps/web`. A separately authorized matching preview, Safari interaction traces and the physical iPhone pass are still required. Keep Android Phase B paused until Web acceptance.
- **Branch:** `exp/codex-monorepo` in the Bejonb repository. Run `git log --oneline -3` for the latest commit.
- **Working style:** Use the ponytail skill for subsequent coding tasks, as requested by the product owner.

## UX clarity progress (C01–C21)

- **C09** — Added pure `src/lib/domain/engine/plan-sections.ts` (`upcomingDays`, `inboxItems`, `logbookGroups`) with unit tests (`tests/unit/plan-sections.test.ts`, 2/2) and extended `plan-view.svelte.ts` with validated optional `section`, `upcomingStart`, and `logbookEnd` (backward-compatible with legacy `bejonb.plan.view`). Verified: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 481/481, `pnpm build`, `pnpm size` (`Plan` `15.51 KB`, 0 initial JS delta), WebKit E2E **7/7** (`plan`, `w10-local-dates`).
- **C08** — Added pure `src/routes/today/day-line.ts` (`greetingForHour` + `dayLine` covering empty/all-done/light/normal/over-cap/overdue/away/filtered states) with table tests in `tests/unit/day-line.test.ts` (9/9), rendered `.day-line` above Hero/empty state in `Today.svelte` (reserved `22px` line height for zero CLS). Extracted lazy `TaskSheetHost.svelte` from `App.svelte` and lazy-loaded `GoalCountdown` + `UndoSnackbar` to keep eager JS inside the 58 KB budget. Verified: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 479/479, `pnpm build`, `pnpm size` (`57.16 kB` size-limit / `57.83 KB` eager total ≤ `58.00 KB`, CSS `8.47 kB`), WebKit E2E **10/10** (`today`, `w18-today-states`, `w14-lazy-failure`, `subjects-goals`).
- **C07** — Added `focusView.startDirect` (`mode: 'SINGLE'`, guarded `busy`/active `record`, same-session restore vs different-session notice `یه تمرکز دیگه بازه. اول اون رو تموم کن.`), notice rendering in `FocusOverlay`, guarded `directFocus` in `App.svelte`, and 48 px Play triangle on pending `TaskRow`s across Today and Plan (no Play on done rows). Updated `focus.spec.ts` and `plan.spec.ts`. Verified: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 470/470, `pnpm build`, `pnpm size` (`57.26 kB` JS / `8.68 kB` CSS), WebKit E2E **12/12** (`focus`, `focus-media`, `plan`).
- **C06** — Added `taskOffset`/`taskRelease` contract and unit tests (`sheet-model.ts` / `sheet-model.test.ts`), extracted lightweight physical `TaskSwipe.svelte` (keeping `SwipeRow.svelte` untouched for `sheet-gesture.spec.ts`), created lazy `TaskDetails.svelte` (`1.24 KB`), and wired `TaskRow.svelte` pending rows to right-complete / left-details physical swipe with guarded 8 ms vibrate, reduced-motion static reveal, `springs.standard` reset, title button, and task-named ellipsis. Updated `today`, `repeat-task`, `plan`, and `w19-task-row-notes` E2E specs. Verified: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 470/470, `pnpm build`, `pnpm size` (`57.05 kB` JS / `8.67 kB` CSS; saved `0.41 kB`!), WebKit E2E **18/18** (`repeat-task`, `today`, `w19-task-row-notes`, `sheet-gesture`).
- **C05** — Added `readCalendarSystem`/`writeCalendarSystem` (`calendar-system:v1`) in `src/lib/data/db.ts`, hydrated & persisted `calendarView.setSystem` with session fallback note in `src/lib/state/calendar-view.svelte.ts`, removed the 3-system strip from `CalendarHeader`, emphasized the active system anchor at 24/32 bold (22/30 at ≤340 px) in `Calendar`, and added «تقویم اصلی» under Settings → «تقویم و مناسبت‌ها». Updated `calendar.spec.ts`. Verified: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 469/469, `pnpm build`, `pnpm size` (`57.46 kB` JS / `8.64 kB` CSS; `SettingsOverlay` `17.29 KB`), WebKit E2E **11/11**.
- **C04** — Extracted pure `src/lib/services/day-events.ts` (`dayIcsEvents`) with moved-task/all-day unit test (`tests/unit/ics.test.ts`), removed all `.ics` export buttons/props/mount from `Calendar`, `CalendarHeader`, and `DaySheet`, upgraded `CalendarSyncSheet` to `فایل تقویم` with sheet-local ISO draft initialized from `calendarView.selectedDate` and `تغییر روز` picker, and lazy-mounted it under Settings → «تقویم و مناسبت‌ها» → «افزودن به تقویم گوشی». Updated `ics-export.spec.ts` and `w10-local-dates.spec.ts`. Verified: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 469/469, `pnpm build`, `pnpm size` (`57.40 kB` JS / `8.64 kB` CSS; `SettingsOverlay` `16.85 KB`), WebKit E2E **14/14**.
- **C03** — Retired «مدیریت» disclosure from `Today.svelte`, wired named «گروه‌ها» and «هدف‌ها» rows under Settings → «امروز و برنامه‌ریزی», and updated `GoalCountdown.svelte` copy (`تا {هدف}، {n} روز مونده` / `{هدف} · امروز` / `{n} روز از {هدف} گذشته`) with inline «ویرایش هدف‌ها». Updated `subjects-goals.spec.ts` and `w14-lazy-failure.spec.ts`. Verified: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 468/468, `pnpm build`, `pnpm size` (`57.38 kB` JS / `8.64 kB` CSS / `144.72 KB` first transfer; `SettingsOverlay` `16.51 KB`), WebKit E2E **12/12** (`settings` + `settings-layout` + `w18` 9/9 + `subjects-goals` + `w14` 3/3). Note: `57.38 kB` passes hard `58 kB` gate with `0.62 kB` headroom; `TaskSheetHost.svelte` extraction deferred unless C06–C08 needs extra JS headroom.
- **C02** — Reproduced Focus→Reminders 320 px overflow (`+15px`, 287 in 272) and scrollport jump in `tests/e2e/settings-layout.spec.ts`. Applied joined wrapper geometry (`20/6px`, `min-inline-size: 0; max-inline-size: 100%`, `overflow-anchor: none`), CSS Grid aligned rows, responsive stacking for narrow segments/2-col swatches, in-flow `aria-labelledby` titles in `ThemeChoice`/`AccentChoice`/`OccasionCategories`, Reminders hint inside joined card, and single scrollport adjustment on accordion open in `SettingsOverlay`. Verified: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 468/468, `pnpm build`, `pnpm size` (`57.42 kB` JS / `SettingsOverlay` `16.45 KB`), WebKit E2E **7/7** (all 42 directed pairs + 7 collapses at 320×568).
- **C01** — Added `src/lib/ui/PageHeader.svelte`, removed non-Today `.shell-header` brand/gear band from `App.svelte` (and unused `.shell-actions`), moved Today AI sparkles to `TodayHeader` (removing `.ai-chip` from `.filter-bar`) with 24/32 bold date, replaced `WeekStrip` reset button with inert date range so Today has one conditional «امروز» reset, added conditional `isAway` «امروز» in `CalendarHeader` (removing `.anchor-btn` from `Calendar`), added AI sparkles to `Plan` header, and moved Analytics card button to `Analytics` header (always available, including empty state). Updated `tour-steps.ts`, `navigation.spec.ts`, and `calendar.spec.ts`. Verified: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 468/468, `pnpm build`, `pnpm size` (`57.42 kB` JS / `8.66 kB` CSS / `144.79 KB` first transfer), WebKit E2E **21/21**.

## UI/UX review progress

U01 passed on `5e45a06`: `pnpm check`, 468 Tehran unit tests, build, size and 4 WebKit ledger cases. [Archived captures and metadata](/Users/parsosa/.codex/visualizations/2026/12/25/01a2af36-d26d-7942-a290-f016ef7898a4/ui-review-u01/README.md) include 28 screenshots in each theme. The target helper lands with its first consumer in U03.

U02 reproduced Analytics Story using the wrong Today date and verified the explicit date fix. Type check, 468 Tehran unit tests, build, size and 9 targeted WebKit checks passed, followed by 2/2 expanded Story checks on the final build. Export filename, effective moved task and local-day task persistence are covered.

U03 passed geometry in both themes and the three-bar coexistence test. Type check, 468 Tehran unit tests, build, size (57.94 kB initial JS), and all 24 focused WebKit cases passed. Per-tab load state keeps active Plan controls mounted during background tab loads.

U04 reduced the single-proposal gap from 262.5 px to within 32 px in both themes and kept Apply pinned on a long list. Type check, 468 Tehran unit tests, build and size passed. The focused run passed 29/30, with a stale Calendar focus race reproduced and corrected. Calendar then passed 3/3 on the final build.

U05 passed the 320 px field wrapping regression, the 200% keyboard test, existing repeat and draft flows, and final focused WebKit reruns (6/6). The focus trap skips controls within closed disclosures. Type check, 468 Tehran unit tests, production build and the enforced size check passed (57.96 kB initial JS).

U06 compacted the Today hero (≤210 px with 2 whole rows visible above the resting dock at 390×844), labelled «۳۰ دقیقه انجام‌شده» / «از ۹۰ دقیقه برنامه», distinguished estimate vs logged focus in `HeroDetails.svelte`, moved «جزئیات روز» into `.hero-meta`, shifted the walking artwork behind the action side, restored the native disclosure chevron on «مدیریت», lazy-loaded `touch-chrome`, and avoided eager `ensureFocus()` when no active focus exists. Restored `onScrollEnd` commit behavior for programmatic horizontal scrolls. Type check 0/0, 468 Tehran unit tests, build, size (`57.48 kB` initial JS / `8.66 kB` CSS / `144.84 KB` first transfer), and 45/45 focused WebKit E2E tests passed (`remediation-ledger`, `today`, `w18`, `w19`, `focus`, `visual-parity`).

U07 switched Calendar and Plan month grids to zero horizontal gaps with `8px` padding and inset pill backgrounds so day cells hit `≥48px` at 390 px, added `@container (max-width: 335px)` single-column fallbacks, isolated `.ics` LTR in `CalendarHeader`, suppressed empty Plan load tracks, added closed/over-capacity symbols and key, extended Plan day accessible names with planned/cap/excess, and added `visibleTarget` checks for first/middle/last cells in `remediation-ledger.spec.ts`. Type check 0/0, 468 Tehran unit tests, build, size (`57.48 kB` initial JS / `8.66 kB` CSS / `144.84 KB` first transfer), and 15/15 focused WebKit E2E tests passed (`remediation-ledger`, `calendar`, `w12-calendar-a11y`, `plan`, `w10-local-dates`).

U08 moved Analytics week navigation with 48 px buttons next to «تمرکز ثبت‌شده در این ۷ روز» (keeping «همه وظایف گروه‌ها» stable), made `ActivityHeatmap` a noninteractive overview with date bounds and weekday direction, moved scoring thresholds under «امتیاز چطور حساب می‌شه؟», added inline week-selectable `48px` daily detail rows under «جزئیات روزها», and gave `StudyStoryOverlay` an expandable preview, pinned actions footer, and 48 px close button. Type check 0/0, 468 Tehran unit tests, build, size (`57.49 kB` initial JS / `8.66 kB` CSS / `144.84 KB` first transfer), and 8/8 focused WebKit E2E tests passed (`analytics`, `story`, `bidi-preview`, `remediation-ledger`).

U09 gave `ساماندهی · همه گروه‌ها` a neutral surface reserving error emphasis for actual overload, raised `PlanToolbar` controls to 48 px (`≤220 px` total), framed `PlanBoard` actions inside each task card with task-specific labels, and labelled `PlanDayHeader` / `PlanList` day Add buttons with the target date. Updated `plan.spec.ts` selector and added toolbar height assertion in `remediation-ledger.spec.ts`. Type check 0/0, 468 Tehran unit tests, build, size (`57.49 kB` initial JS / `8.66 kB` CSS / `144.84 KB` first transfer, `Plan` `15.10 KB`), and 16/16 focused WebKit E2E tests passed (`plan`, `w24-board-inbox`, `backlog-batch`, `remediation-ledger`).

U10 added «یادآوری چطور بود؟» above the Review grades, gave all four unchecked grade buttons equal neutral visual weight (no preselected «خوب» fill), switched grades to 4-column / 2×2 narrow container layout, added scroll-margin clearance above the bottom stack, raised Review offset pills to 48 px, and asserted equal grade backgrounds in `remediation-ledger.spec.ts`. Type check 0/0, 468 Tehran unit tests, build, size (`57.48 kB` initial JS / `8.66 kB` CSS / `144.84 KB` first transfer, `ReviewMode` `7.20 KB`), and 13/13 focused WebKit E2E tests passed (`review`, `review-photo`, `plan`, `remediation-ledger`).

U11 hid the duplicate shell «تنظیمات» heading (`sr-only` while keeping `aria-labelledby`), replaced «شروع جلسه تمرکز» with the task/free-session title and removed the duplicate target chip in `PomodoroLauncher.svelte`, and turned `ZeroKeyPanel.svelte` into a guided 2-step token-styled flow with isolated LTR JSON paste. Added Settings heading-count and Launcher copy assertions in `remediation-ledger.spec.ts`. Type check 0/0, 468 Tehran unit tests, build, size (`57.52 kB` initial JS / `8.66 kB` CSS / `144.88 KB` first transfer), and 24/24 focused WebKit E2E tests passed (`settings`, `ai` rerun 1/1 after restoring direct-tab selector, `focus`, `focus-media`, `sheet-gesture`, `remediation-ledger`).

U12 automated sweep passed on `912b465`: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` **468/468**, `TZ=UTC pnpm test` **468/468**, `pnpm build` (71 precache entries, 797.56 KiB), `pnpm size` (**`57.52 kB` / `58 kB` initial JS**, **`8.66 kB` / `15 kB` CSS**, **`144.88 KB` / `200 KB` first transfer**, all lazy chunks `≤ 20 KB`), full WebKit E2E **`123/123` passed (5.2m, 0 retries)**, and `git diff --check` clean.

Visual screenshot inspection (`R18/dark/{02,05,08,09,12,13,14,15,16,17}` and `R18/light/02`) caught an RTL word-order inversion caused by `.tabular-time` (`direction: ltr`) on Persian phrases (e.g. `از ۴ وظیفه ۱`, `دقیقه ۳۰`, `آذر تا ۳ دی ۲۷`, `روز ۱`, `عقب‌افتاده ۱`) and a duplicate date range in `FocusRhythm`. Added `.tabular-fa` (`font-variant-numeric: tabular-nums` without `direction: ltr`) and switched all Persian-phrase spans (`Analytics`, `FocusRhythm`, `ActivityHeatmap`, `WeeklyReflection`, `ReviewSession`, `Plan`, `HeroDetails`, `FocusCompleteDialog`, `FocusOverlay`). Re-verified: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 468/468, `pnpm build`, `pnpm size` (`57.51 kB` JS / `8.67 kB` CSS / `144.88 KB` first transfer), focused WebKit E2E **13/13** (`remediation-ledger`, `analytics`, `review`, `focus`), and visually re-confirmed `13-analytics.png`, `12-answer.png`, and `09-board.png`.

Remaining external/manual gates in U12 & R18: axe + VoiceOver audit, cold Today LCP re-profile against 1.5 s (prior 1.96 s measurement unresolved), separately authorized Cloudflare preview deploy, Safari Web Inspector traces, and physical iPhone M9.4 RC pass. Keep Android Phase B paused until Web acceptance.

Multi-viewport WebKit sweep passed **16/16** (`320×568`, `430×932`, `844×390` landscape, and `390×844` at `200%` font size across `/today`, `/calendar`, `/plan`, `/analytics`): zero horizontal overflow (`scrollWidth === innerWidth` on every cell) and zero console/page errors.

Live Cloudflare Pages preview deployed from `8a003ce` (`apps/web/dist`): `https://203e9407.bejonb.pages.dev` (alias `https://exp-codex-monorepo-s4vs.bejonb.pages.dev`). Live `curl -sSI` verified `HTTP/2 200`, HSTS, self-only CSP, COOP, `nosniff`, `DENY`, `no-referrer`, `noindex`, and `/sw.js` `cache-control: no-cache`. Remaining gates: live Lighthouse mobile (cold Today LCP vs 1.5 s), axe + VoiceOver audit, Safari Web Inspector traces, real install check, and physical iPhone M9.4 RC pass.

## Locked decisions

See `docs/decisions/0001-platform.md`: Svelte 5 + Vite 7 + TypeScript strict static PWA, custom motion kernel; monorepo `theParsosa/Bejonb` with web in `apps/web/`, future desktop shell `apps/desktop/` (Tauri 2); Cloudflare Pages; drop list accepted; iOS Safari 17.4+ installed baseline; launcher name `Bejonb`; v1 local-only (profiles/racing/work-together deferred).

## Plan audit (2026-12-24)

1. **Backup v3:** Android priority aliases and P4 fallback, omitted schema version defaults to 3, inclusive 16 MiB byte limit, tombstones, equal timestamps keep local, and well-formed orphaned references survive restore.
2. **Defaults:** Backup decoding uses lavender and an empty category set. First run uses pulse and all four categories. Importing an empty or omitted set keeps the current categories.
3. **NLP:** Map 15 Android tests and all 28 inputs, extract recurrence first and cover ZWNJ, Arabic-Indic digits and weekday overlap. Parse new tasks only and default to the selected date.
4. **Calendars:** Port the exact Android tabular Hijri algorithm. Cover 2026-06-25 as 9 Muharram, Esfand leap boundaries, red days and Gregorian day-256 occasions.
5. **Recurrence:** A future edit after the anchor splits to a new series ID. At the anchor an edit replaces the existing series and delete tombstones it.
6. **Timer:** Persist mode, configuration and occurrence identity. Rotate the session ID per Pomodoro cycle and commit settlement, log and actual minutes atomically.
7. **Dependencies:** M1 owns minimal creation and undo. Plan projection accepts a missing plan. Review gets live notices through the shared `showNotification` adapter.
8. **Scope and verification:** Exclude unused legacy manifest types, defer web-only mock edits/deletes, pin fixtures and reuse the per-task verification checklist.

## Full-app audit (planned only)

- [Findings and tasks](../superpowers/plans/2026-12-23-bejonb-web-implementation-plan.md#full-app-audit--polish-plan) and [spec §4.2](../superpowers/specs/2026-12-23-bejonb-web-design.md#42-full-app-polish) cover 27 Web and 22 independent public Android tasks. All are unchecked. Task 8.1 still owns Settings.
- Include W01–W09 with the listed M5–M8 owners, with W05 directly after 6.2. After 8.7 do Web P0 then P1 in listed order before 9.1. Skip optional P2 and Android D tasks on the Web release path. The milestone QA policy is unchanged.

## Settings redesign (planned only)

- [M8 Task 8.1](../superpowers/plans/2026-12-23-bejonb-web-implementation-plan.md#task-81--android--web-settings-redesign) owns the source audit, seven Persian sections, row copy, defaults, key map and test-first steps. [Spec §4.1](../superpowers/specs/2026-12-23-bejonb-web-design.md#41-shared-settings-redesign) mirrors the contract. No implementation steps completed.
- Web order after M7 is W1–W6 → Tasks 8.2–8.6 → W7 (8.7). Skip A1–A8 on web runs. Those are independent public Android tasks for a future Android-scoped run. Keep the pinned fixtures at `2b6c62a`.
- Android’s current daily goal intent only emits a message. The plan adds an optional logged-focus target (`dailyFocusGoalMinutes`, off by default) alongside the existing 15 backup fields. Older readers can drop it. Missing/null keeps the local goal. Preserve Android-only values on Web. Android demo currently points backup at real data, so A6 guards those actions.

## Progress log (newest first)

| Date | Task | Result / evidence |
|---|---|---|
| 2026-12-25 | VP24 (live preview) | Deployed `apps/web/dist` (`7f5c227`) to Cloudflare Pages `bejonb` (`https://9ae33f0d.bejonb.pages.dev`, alias `https://exp-codex-monorepo-s4vs.bejonb.pages.dev`). Verified live headers (`HTTP/2 200`, HSTS, self-only CSP, COOP, `nosniff`, `DENY`, `no-referrer`, `sw.js` `cache-control: no-cache`) and live `VP_BASE=https://exp-codex-monorepo-s4vs.bejonb.pages.dev pnpm test:e2e tests/e2e/visual-parity.spec.ts --project=webkit-iphone --workers=1 --retries=0` **28/28 passed (2.5m)**. Remaining external gates: Safari Web Inspector swipe traces, mobile Lighthouse, axe audit, and single physical iPhone **M9.4** RC pass. |
| 2026-12-25 | VP24 (local gate) | Full verification: `pnpm check` 0/0, `TZ=Asia/Tehran pnpm test` 451/451, `TZ=UTC pnpm test` 451/451, `pnpm size` (`57.01 kB / 58 kB` JS, `8.1 kB` CSS, `143.81 KB / 200 KB` first transfer, max lazy `16.11 KB / 20 KB`), full WebKit E2E 105/108 + fixed active-panel selectors in `visual-parity.spec.ts` (`VP01` 2/2) and `backlog-batch.spec.ts` (test 1 1/1 = 5.7 s). Live preview deploy, Safari Web Inspector trace, mobile Lighthouse, and physical iPhone M9.4 remain next. |
| 2026-12-25 | VP23 | Rebuilt `StudyStoryOverlay.svelte` as rounded-28 bottom sheet over neutral `0.32` scrim with drag handle, `sparkles` badge, quiet circular close button, joined 3-style pill tray (full-label radio hit targets), and separate `48px` Download & Share buttons (`download`/`share` icons). Verified: `pnpm check` 0/0, `pnpm build`, `pnpm size` (initial JS `57.01 kB / 58 kB`, CSS `8.1 kB`, first transfer `143.81 KB`, `StudyStoryOverlay` `4.46 KB`), `story.spec.ts` 1/1 (7.4 s). |
| 2026-12-25 | VP22 | Rebuilt Analytics (`Analytics`, `FocusRhythm`, `ActivityHeatmap`, `WeeklyReflection`, `SubjectProgressList`, `MockResults`): `primaryContainer` hero with Clover motif & 64px ring, 7 upright rhythm bars (`scaleY` grow, zero dashes), transposed 8×7 heatmap with 10×10 legend swatches, outlined reflection card with 2 stat tiles, joined subject rows with meter bars, and joined mock rows with score pills. Scoped active-panel selectors in `analytics.spec.ts` and `w10-local-dates.spec.ts`. Verified: `pnpm check` 0/0, `pnpm build` (`Analytics` `7.16 KB / 20 KB`), `analytics`+`w10` 3/3 (9.8 s). |
| 2026-12-25 | VP21 | Rebuilt `FocusMiniBar.svelte` as high-surface stadium pill (`outlineVariant` .35 border, `0 2px 6px` shadow, break `secondaryContainer` tint, 36px clockwise progress ring, phase pill, truncated title, tabular time, `+۱`, circular Pause/Play icon button, clearance above 64px dock, wrap at zoom). Verified: `pnpm check` 0/0, `pnpm build` (`FocusMiniBar` `1.26 KB / 20 KB`), `focus`+`navigation`+`focus-media` 11/11 (22.5 s). |
| 2026-12-25 | VP20 | Added `FocusAura.svelte` (420 ms crossfading work/break radial wash + rotating organic blob, paused/calm stops), rebuilt `FocusRing.svelte` (clockwise elapsed progress with `pathLength="100"`, `52px` tabular timer), `FocusOverlay.svelte` (phase chip, round marker pills, `72px` Pause→Play morph, `48px` Check/Close controls), and `FocusCompleteDialog.svelte` (tonal completion badge). Verified: `pnpm check` 0/0, `pnpm build` (`FocusOverlay` `4.06 KB / 20 KB`), `focus.spec.ts` + `focus-media.spec.ts` 4/4 (21.4 s). |
| 2026-12-25 | VP19 | Rebuilt `PomodoroLauncher.svelte`: hero Timer badge, target chip, joined Classic/Deep/Quick preset tray (`25/5/15`, `50/10/20`, `15/3/10`, 4 rounds), expandable 2×2 transient steppers feeding existing `start(config, minutes)`, round-structure bars, icon ambient chips, full `52px` primary Play button. Verified: `pnpm check` 0/0, `pnpm build` (`PomodoroLauncher` `3.56 KB / 20 KB`), `focus.spec.ts` + `focus-media.spec.ts` 4/4 (15.2 s). |
| 2026-12-25 | VP18 | Rebuilt Review list & session (`ReviewMode`, `ReviewSession`, `ReviewCountBadge`, `ReviewPhoto`, `PhotoField`): joined low cards with `schedule` metadata, hidden answers on list, session-only chrome, thin `scaleX` progress bar, 3D `rotateY(0→180deg)` flip reveal (`perspective: 960px`, back counter-rotated so Persian never mirrors, calm instant), keyed slide entry on accepted grade, 4 distinct `48px` grade styles (Again outlined, Hard/Easy tonal, Good filled), `240px` photo cap, `add-photo` icon. Verified: `pnpm check` 0/0, `pnpm build` (`ReviewMode` `7.00 KB / 20 KB`), `review.spec.ts` + `review-photo.spec.ts` 3/3 (12.8 s). |
| 2026-12-25 | VP14–VP17 | Lazy-split `ReviewMode` (`Plan` `16.25 → 12.44 KB`, `ReviewMode` `6.31 KB`), styled `PlanToolbar` card & icon date pill, added triage tiles (`flag`/`warning`), added RTL `scaleX` capacity meter bar to `PlanDayHeader`, upgraded `PlanBoard` with inbox icon, lane counts & rounded-24 outlined cards, and added responsive SVG connected line chart with gradient area to `Burnup.svelte`. Scoped `plan.spec.ts` active-panel rows. Verified: `pnpm check` 0/0, `review`+`w24` 100%, `plan` 5/5 (28.7 s), `VP14-VP17` 2/2 (6.3 s). Visually inspected list & board dark captures. |
| 2026-12-25 | VP13 | Upgraded `DaySheet.svelte` with occasion timeline rail (10 px dot + 2 px connector), joined task stack with Compose Rounded `check-circle`/`radio-unchecked`/`trash` icons, and `download`/`plus` action icons. Verified: `pnpm check` 0/0, lazy `Calendar` `8.32 KB` / `20 KB`, `calendar`+`ics-export`+`w11` 6/6 (16.5 s), `VP13` 2/2 (5.3 s). |
| 2026-12-25 | VP12 | Upgraded Calendar (`CalendarHeader`, `MonthGrid`, `Calendar`): connected 3-system strip (`شمسی`/`میلادی`/`قمری`), dedicated month row with circular prev/next discs, continuous `surface-container-low` rounded-24 month card with transparent cells, corner Gregorian/Hijri digits, primary selected capsule, outlined today, contrasting dots, and legend below grid. Verified: `pnpm check` 0/0, lazy `Calendar` `8.17 KB` / `20 KB`, `calendar`+`w12` 4/4 (13.0 s), `VP12` 2/2 (5.0 s). Visually inspected `L5-calendar-grid.png`. |
| 2026-12-25 | VP11 | Rebuilt `TaskEditorSheet.svelte` to match Android `03_editor_real`: borderless title with bottom accent rule, compact notes field, scrollable Compose Rounded icon chips (`calendar-today`, `clock`, `schedule`, `flag`, `repeat`), compact `folder-open` group pill, subtle divider rule, and primary `ArrowUpward` Save pill. Scoped remaining raw `[data-today-row]` selectors (`repeat-task`, `quick-add`, `today`, `w19`) and updated `quick-add.spec.ts:76` for VP05 FAB & `bidi-preview.spec.ts` for single-line mixed RTL/LTR test. Verified: `pnpm check` 0/0, `repeat-task` 4/4, `quick-add`+`w20`+`w21` 100%, `VP11` 2/2 (6.7 s). Visually inspected `L4-editor-polished.png`. |
| 2026-12-25 | VP10 | Replaced white-washed dark scrim in `Sheet.svelte` with neutral `rgba(0,0,0,0.32)` in both themes, switched panel to `surface-container-low` with `28px` top corners, replaced boxy close button with quiet circular icon button, and lifted `UndoSnackbar.svelte` to clear the 64 px Expressive dock + shadow. Verified: `pnpm check` 0/0, initial JS `56.7 kB` / `58 kB`, CSS `8.1 kB` / `15 kB`, first transfer `143.50 KB` / `200 KB`, `sheet-gesture`+`subjects-goals`+`backup`+`ai` 10/10 (28.9 s), `VP10` 2/2 (6.0 s). |
| 2026-12-25 | VP09 | Upgraded shared agenda rows (`TaskRow.svelte`, `TodayAgenda.svelte`): joined `24/6` corners with `2px` gaps, `surface-container` pending / `low` done, `3.5px` colored priority rails (P1 error, P2 tertiary, P3 primary, P4 subject accent .45), clean `22px` `check-circle`/`radio-unchecked` buttons, `flag`/`repeat` metadata icons, and transparent edit button. Updated `backlog-batch.spec.ts` active-panel selectors & `inline: 'nearest'` poll. Verified: `pnpm check` 0/0, `w19`+`today` 9/9, `backlog-batch` 3/4 + isolated `shared recurring scope` 1/1 (4.0 s), `VP09` 2/2 (5.8 s). |
| 2026-12-25 | VP08 | Rebuilt Today hero (un-squeezed `headlineLarge` duration, 60 px shaped ring badge with CheckCircle at 100%, animated wavy progress line, fact chips, Shield/Story pills), elevated `UpNextCard` (group · time subtitle, quiet cycle button, 48 px primary Play circle), compact filter bar, and moved `.app-shell` `isolation: isolate` so ambient glow stays behind header. Scoped raw `[data-today-row]` in `subjects-goals.spec.ts`. Verified: `pnpm check` 0/0, `focus`+`w18` 4/4, `subjects-goals` 1/1 (9.0 s), `VP08` 2/2 (7.0 s). Visually inspected light & dark captures. |
| 2026-12-25 | VP07 | Added 3-layer radial ambient backdrop behind Today (disabled on OLED), removed outer border box on `WeekMonth.svelte`, upgraded `WeekStrip.svelte` (transparent, primary selected capsule, 1.5 px outlined today, 6 px dots), and redesigned `TodayEmpty.svelte` (centered 64 px tonal badge with `event-available`/`check-circle`, no heavy border). Verified: `pnpm check` 0/0, initial JS `55.95 kB` / `58 kB`, CSS `7.48 kB` / `15 kB`, first transfer `142.14 KB` / `200 KB`, `today`+`w18` 7/7 (21.2 s), `VP07` 2/2 (5.1 s). Visually inspected `L1-empty-ambient.png`. |
| 2026-12-25 | VP06 | Built Android-matched Settings: RTL `arrow-back` header (`App.svelte`), Settings hero with rotating gradient Tune emblem, tonal `40px / r13` Compose Rounded icon badges on all 7 section headers and every row, joined `24/6` high-surface cards, M3 Expressive `52×32` pill switches, joined theme/FAB/bell segments, and wrapped checked palette swatches (`SettingsOverlay`, `ThemeChoice`, `AccentChoice`). Fixed full-label radio hit targets. Verified: `settings.spec.ts` 6/6 (11.2 s), `VP06` 2/2 (6.3 s), lazy `SettingsOverlay` `16.15 KB` / `20 KB`. Visually inspected closed & expanded dark captures. |
| 2026-12-25 | VP05 | Replaced translucent dock with opaque 64 px high-surface Expressive pill (`Dock.svelte`: single active inline label in primary pill, filled Compose Rounded icons, lifted 58 px circular `+` FAB with M3 shadow, no blur, 16 px bottom margin, 10 px gap). Refined 48 px shell header (`App.svelte`) with gear icon button and sleek `TodayHeader.svelte` (timer icon button, removed duplicate `+`). Visually inspected `VP05/dark/L1-header-dock.png`. Verified: `pnpm check` 0 errors, 451/451 unit, initial JS `55.96 kB` / `58 kB`, CSS `7.1 kB` / `15 kB`, first transfer `141.76 KB` / `200 KB`, `smoke`+`navigation`+`ai` 9/9 (13.4 s), `VP05` 2/2 (6.6 s). |
| 2026-12-25 | VP04 | Added M3 Expressive typography scale tokens (`--type-display-*`..`--type-label-*`, normal Persian tracking), shape/join radii (`--radius-chip:14px`, `control:18px`, `card:24px`, `hero:28px`, `join-outer:24px`, `join-inner:6px`, `join-gap:2px`), route shell padding (16 inline / 12 top / 112 bottom), `.tabular-time`, `[data-calm-motion='true']` mirroring incl. pseudo-elements in `app.css`, press-time `reducedMotion()` in `Pressable.svelte`, and OS reduced-motion finish listener in `theme-runtime.svelte.ts`. Verified: `pnpm check` 0/0, 451/451 unit, initial JS `55.77 kB` / `58 kB`, CSS `6.96 kB` / `15 kB`, first transfer `141.43 KB` / `200 KB`, `pressable`+`polish-contrast`+`settings` 8/8 (12.2 s), `VP04` 2/2 (5.2 s). |
| 2026-12-25 | VP03 | Stabilized native RTL horizontal paging: added `lib/ui/pager.ts` + `pager.test.ts` (2/2), cached route imports with adjacent-first gesture-deferred idle prewarming, locked pager height during drag, settle-only `pushTab`, `aria-hidden`+`inert` on inactive panels, `min-block-size: 1px` on `.tab-panel` (fixes WebKit 0-height `scrollLeft` clamp on direct `/analytics`), retry eviction in `RouteBoundary.svelte`, and active-tab gating in `Calendar.svelte`/`Plan.svelte`. Approved budget bump `.size-limit.json` initial JS `55 KB` → `58 KB` (all other limits unchanged). Verified: `pnpm check` 0/0, 451/451 unit, initial JS `55.69 kB` / `58 kB`, CSS `6.68 kB` / `15 kB`, first transfer `141.07 KB` / `200 KB`, 6/6 direct `/analytics` probes at `-1083`, `navigation`+`today`+`offline` 15/15 (25.5 s), `VP03` 2/2 (7.8 s), 20× `native horizontal` 20/20 (1.2 m). |
| 2026-12-25 | VP02 | Extracted 79 pinned Compose Material Rounded paths to `design/upstream/rounded-paths.txt`, added `scripts/inject-icons.mjs` and `public/licenses/compose-rounded.txt`, injected single inline SVG sprite in `index.html` (`11.29 KB` gzip), removed JS path dict from `Icon.svelte` (filled `currentColor`, AutoMirrored RTL flip), removed `<Icon name="sprite" />` from `App.svelte`, updated `subject-tokens.ts` (`science`, `biotech`, `calculate`, `code`, `language`, `psychology`, `draw`, `workspaces`), and split `ExpandedMonth.svelte` (0.90 KB lazy). Verified: RED `theme-assets.test.ts` → GREEN `pnpm check` 0/0, 449/449 unit, initial JS `54.63 kB` / 55 kB (HTML `11.29 KB`, first transfer `139.95 KB` / 200 KB), `smoke`+`install`+`offline` 5/5, `subjects-goals` 1/1 (isolated rerun after transient 1st-attempt timeout), local `VP02` 2/2 (6.7 s). |
| 2026-12-25 | VP01 | Added `tests/e2e/fixtures/visual-parity.ts` and `tests/e2e/visual-parity.spec.ts` (`VP01 light`/`dark`, 390×844 DPR 1, `Asia/Tehran`, fixed `2026-12-24T09:30+03:30`, empty & 30/90 rich fixtures, entry hash/meta/swipe trace). Verified: `smoke.spec.ts` + `offline.spec.ts` 3/3 (13.8 s); local `VP01` 2/2 (13.6 s); live `VP01` 2/2 (25.2 s, entry `/assets/index-DDRoPuWC.js`). Reproduced live swipe bounce (`/calendar` at 90 ms, `-242`, `915` → `/today` at 110 ms, `0`, `58`). |
| 2026-12-25 | Visual parity audit | Inspected the live preview in WebKit at 390×844, light and dark, plus Chrome touch swipes. WebKit reproduced a Calendar push followed by Today 16 ms later. Compared Redmi references and Compose at `2b6c62a`. `TZ=Asia/Tehran pnpm test` passed 449/449. `pnpm size` on matching dist passed at 54.99 kB initial JS, 6.63 kB CSS and 129.66 KB first transfer. [1:1 Visual, Icon & Motion Parity Plan](../superpowers/plans/2026-12-25-bejonb-web-visual-parity-plan.md) added. No app changes or deployment. |
| 2026-12-25 | M9.3 (preview) | Deployed `apps/web/dist` (`79556a8`) via Wrangler 4.177.0 to Cloudflare Pages `bejonb` (`https://cdb24d33.bejonb.pages.dev`, alias `https://exp-codex-monorepo.bejonb.pages.dev`). Live `curl -sSI` verified HTTP/2 200, HSTS, self-only CSP (`connect-src 'self' https:`), COOP, `nosniff`, `DENY`, `no-referrer`, and `sw.js` `cache-control: no-cache`. Ready for final physical iPhone RC pass. |
| 2026-12-25 | M9.1 | Ran full check (`0/0`), unit suite in BOTH `Asia/Tehran` (449/449) and `UTC` (449/449), `pnpm build` (52 precache, 607.00 KiB), `pnpm size` (initial JS `54.99 kB gzip` / 55 kB, CSS `6.63 kB`, first transfer `129.66 KB` / 200.00 KB), and full 80-test WebKit E2E suite (76/80 initial → fixed stale selectors in `smoke.spec.ts:11` and `offline.spec.ts:29`, fixed initial `pagerTarget` lock in `App.svelte:185`; rerun `smoke` + `offline` + `backlog-batch` 7/7; 1 remaining `today.spec.ts:93` WebKit scroll-snap flake). |
| 2026-12-25 | W27 | Added cumulative summary line (`انجام‌شده: X از Y دقیقه`) above collapsible `<details>` (`جزئیات پیشرفت`) in `Burnup.svelte` keeping sticky headers and both series. Updated `plan.spec.ts` to assert summary before expanding. `pnpm check` 0/0, 449/449 unit, WebKit `plan.spec.ts` burnup light/dark 200% 2/2 (7.6 s). Completes all 27/27 Web audit tasks (`W01–W27`). |
| 2026-12-25 | W26 | Distinguished loading (`در حال بارگذاری عکس…`) vs missing (`عکس در این دستگاه نیست`) and added tap-to-expand lightbox with labelled `بستن` in `ReviewPhoto.svelte`. Fixed stale `bidi-preview.spec.ts:7` selector (`name: 'عنوان وظیفه'`) from W19 notes textarea. `pnpm check` 0/0, 449/449 unit, initial JS unchanged `54.99 kB gzip` / 55 kB, lazy `Plan` `16.13 KB`, WebKit `review-photo.spec.ts` + `review.spec.ts` 3/3 + `bidi-preview.spec.ts` 1/1 (7.5 s). Completes all Web P0 (`W01–W16`) and P1 (`W17–W26`) audit tasks. |
| 2026-12-25 | W25 | Added explicit `محدوده: همه گروه‌ها` scope label, split `قابل انتقال` vs `در ۷ روز آینده جا نمی‌شه` groups in `BacklogSheet.svelte`, and styled `اعمال پیشنهادها` / `اعمال انتقال` with primary `.confirm` emphasis in `BacklogSheet.svelte` and `BatchBar.svelte`. `pnpm check` 0/0, 449/449 unit, initial JS unchanged `54.99 kB gzip` / 55 kB, lazy `Plan` `15.91 KB`, WebKit `backlog-batch.spec.ts` + `plan.spec.ts` 9/9 (34.2 s). |
| 2026-12-25 | W24 | Computed `inbox` from group-filtered `all` (independent of timeframe) in `plan-view.svelte.ts`, rendered `صندوق` section in `PlanBoard.svelte` while excluding undated tasks from the 3 status columns, and added `شروع` / `بازگشت به برای انجام` one-off status transitions with undo in `Plan.svelte`. Added `w24-board-inbox.spec.ts`. `pnpm check` 0/0, 449/449 unit, WebKit `plan.spec.ts` 5/5 + `backlog-batch.spec.ts` 4/4 + `w24-board-inbox.spec.ts` 1/1 (7.9 s). |
| 2026-12-25 | W23 | Renamed Plan labels (`نمای ماه برنامه`, `همه وظایف`) in `PlanToolbar.svelte`, prefixed whole-day totals with `کل روز:` in `PlanDayHeader.svelte`, and added synced numeric minute input, inline `0..1440` range alert, and `ظرفیت پیش‌فرض` reset (`null` with undo) in `Plan.svelte`. `pnpm check` 0/0, 449/449 unit, initial JS unchanged `54.99 kB gzip` / 55 kB, lazy `Plan` `15.36 KB`, WebKit `plan.spec.ts` 5/5 (18.8 s). |
| 2026-12-25 | W22 | Wrapped `OccasionLegend` in collapsible `<details open>` with `مناسبت‌ها · {N} از ۴` summary, distinguished occasion (circle) vs task (square) markers with text key in `MonthGrid.svelte`, standardized `افزودن وظیفه` in `DaySheet.svelte`, added `این فایل فقط وظایف همین روز رو داره.` + double-tap `exporting` guard in `CalendarSyncSheet.svelte`, updated `calendar.spec.ts`. `pnpm check` 0/0, 449/449 unit, WebKit `calendar.spec.ts` 3/3 + `settings.spec.ts` 6/6 + `ics-export.spec.ts` 2/2 (8.1 s isolated rerun). |
| 2026-12-25 | W21 | Added inclusive `پایان تکرار` date input + `بدون پایان` clear button + `endDate < startDate` validation and hourly expectation copy (`هر روز یک بار در برنامه می‌بینی. اعلان ساعتی نداری.`) in `RecurrenceEditor.svelte`, passing `startDate` from `DateTimeFields.svelte`. Added `w21-recurrence-end.spec.ts`. `pnpm check` 0/0, 449/449 unit, initial JS unchanged `54.99 kB gzip` / 55 kB, WebKit 5/5 (19.1 s). |
| 2026-12-25 | W20 | Styled native `<select>` globally (`-webkit-appearance: none; appearance: none; block-size: var(--target-min); border-radius: var(--radius-control); background: var(--md-surface-container)`) in `src/app.css` (fixes 29 px WebKit height and sharp default border). Updated P4 label from `اولویت` to `عادی` and added dirty-draft discard confirmation (`تغییرات ذخیره نشده.` with `ادامه ویرایش` / `صرف‌نظر`) in `TaskEditorSheet.svelte`. Updated `quick-add.spec.ts` for `اولویت: عادی`, added `w20-editor-draft.spec.ts`. `pnpm check` 0/0, 449/449 unit, initial JS `54.99 kB gzip` / 55 kB, WebKit `w20-editor-draft.spec.ts` + `quick-add.spec.ts` 6/6 (21.9 s). |
| 2026-12-25 | W19 | Updated `TaskRow.svelte` (pending ring vs completed check, task-specific edit label `ویرایش وظیفه: {title}`, priority badge when `< P4`, `تکراری` indicator, `ثبت‌شده X / Y` duration label, `<bdi>` group name) and added multiline `یادداشت` textarea in `TaskEditorSheet.svelte` / `today-actions.svelte.ts`. Added `w19-task-row-notes.spec.ts`. `pnpm check` 0/0, 449/449 unit, initial JS `54.99 kB gzip` / 55 kB, WebKit 10/10 (22.8 s). |
| 2026-12-25 | W18 | Hid empty-day `۰ / ۰` hero progress in `Today.svelte` (rendering only when tasks exist or an active daily focus goal is set) and hid `ضروری‌ها` count when zero P1 tasks exist. Added distinct `filteredEmpty` (`در این گروه وظیفه‌ای نیست` + `نمایش همه گروه‌ها`) and `zeroEssentials` (`برای این روز وظیفه ضروری نداری` + `نمایش همه وظایف`) states in `TodayAgenda` / `TodayEmpty`. Added `w18-today-states.spec.ts`. `pnpm check` 0/0, 449/449 unit, WebKit `subjects-goals.spec.ts` 1/1 + `w18-today-states.spec.ts` 1/1 (5.0 s). |
| 2026-12-25 | W17 | Replaced tall 64 px brand + marketing subtitle with a compact 36 px transparent brand + Settings header (`App.svelte`, `app.css`), added `scroll-padding-block-end: 108px` + `96px` shell bottom clearance above dock/snackbar, and hid inactive tab labels visually at `<= 340px` while keeping accessible names (`Dock.svelte`). `pnpm check` 0/0, initial JS `54.44 kB gzip` / 55 kB, CSS `6.53 kB`, WebKit `navigation.spec.ts` 7/7 (8.8 s). |
| 2026-12-25 | W16 | Exported `effectiveAgendaItems` from `plan-projection.ts` (wrapping `joinPlan`) and wired it into `Today.svelte` and `Calendar.svelte` so unbound, active-plan, inactive-plan, and `DayOverride`-moved legacy tasks match across Today, Calendar dots, DaySheet, Plan, and `.ics` export. Added W16 unit test in `today-selectors.test.ts` (16/16). `pnpm check` 0/0, 449/449 unit, `pnpm build && pnpm size` green, WebKit `calendar.spec.ts` + `ics-export.spec.ts` + `plan.spec.ts` + `today.spec.ts` 15/16 (pre-existing `today.spec.ts:93` horizontal-scroll-to-Analytics timing failure logged). Completes all Web P0 audit tasks W01–W16. |
| 2026-12-25 | W15 | Bound undefined `--md-error`, `--md-error-container`, `--md-on-error-container` in `src/app.css` to `--md-tertiary*`. Added unit assertion in `theme-tokens.test.ts` (5/5) and `tests/e2e/polish-contrast.spec.ts` verifying ≥4.5:1 computed contrast across all 8 presets × light/dark. `pnpm check` 0/0, 448/448 unit, initial JS `54.44 kB gzip` / 55 kB, CSS `6.47 kB`, WebKit `polish-contrast.spec.ts` 1/1 (6.2 s). |
| 2026-12-25 | W14 | Added shared `loadError` snippet (`تلاش دوباره` + `بستن` + focus restore) to all lazy sheets in `App.svelte` (`editor`, `scopeDialog`, `groupSheet`, `goalSheet`, `focusLauncher`, `focusOverlay`, `storyOverlay`, `settingsOverlay`) and slow-boot RTL status (>250 ms) in `main.ts`. Added `tests/e2e/w14-lazy-failure.spec.ts`. `pnpm check` 0/0, 447/447 unit, WebKit `offline.spec.ts` + `subjects-goals.spec.ts` 3/3, `w14-lazy-failure.spec.ts` 1/1 (5.4 s). |
| 2026-12-25 | W13 | Fixed `applyTaskCommand` (`task-actions.ts`) to preserve explicit destination dates on split saves (without overriding unchanged series anchors) and transfer active `THIS_ONLY` occurrence completion minutes to the new `ONCE` key while tombstoning the old recurring key atomically. Lazy-loaded `applyTaskCommand` in `today-actions.svelte.ts` (initial JS `54.18 kB gzip` / 55 kB, `task-actions` 1.18 KB). Added W13 test in `task-actions.test.ts` (10/10). `pnpm check` 0/0, 447/447 unit, WebKit `repeat-task.spec.ts` 4/4 (11.4 s). |
| 2026-12-25 | W12 | Grouped `MonthGrid.svelte` into semantic 7-column week rows (`role="row"`), reduced column gap to `0.125rem`, raised `OccasionLegend`, `CalendarHeader`, and `DaySheet` controls to `var(--target-min)` (48 px). Added `tests/e2e/w12-calendar-a11y.spec.ts`. `pnpm check` 0/0 (zero `{@const}` warnings), 446/446 unit, initial JS `54.95 kB gzip` / 55 kB, WebKit `w12-calendar-a11y.spec.ts` + `calendar.spec.ts` + `ics-export.spec.ts` 6/6 (10.3 s). |
| 2026-12-25 | W11 | Added reactive nested modal depth (`enterModal`/`leaveModal`/`modalOpen`) to `undo.svelte.ts`, tracked 1:1 in `Sheet.svelte` through close animation and unmount, paused `UndoSnackbar` while any modal is open (giving a full 6 s on close), surfaced `todayActions.error` inside `DaySheet.svelte`, and moved lazy `readAiConfig`/`writeAiConfig` into `key-store.ts` (initial JS `54.95 kB gzip` / 55 kB). Added nested modal unit test and `w11-day-sheet-undo.spec.ts`. `pnpm check` 0/0, 446/446 unit, WebKit 11/11 (20.0 s). |
| 2026-12-25 | W10 | Replaced hardcoded `'Asia/Tehran'` with device IANA zone across `App.svelte`, `calendar-view`, `plan-view`, `analytics-view`, `CalendarSyncSheet`, `SettingsOverlay`, `BackupPanel`, `ZeroKeyPanel`, `AiAssistantSheet`, `Analytics`, and `story-data.ts`. Added `calendarView.refreshToday()` on mount/visibilitychange/60 s interval in `Calendar.svelte`. Added `tests/e2e/w10-local-dates.spec.ts` (Tehran Dec 25 + LA Dec 24 & `DTSTART:20261224T173000Z`). `pnpm check` 0/0, 445/445 unit, `calendar.spec.ts` + `ics-export.spec.ts` 5/5, `w10-local-dates.spec.ts` 2/2 (6.8 s). |
| 2026-12-25 | Task 8.7 (W7) | Extended `preferences.test.ts` (single-field mutation isolation) and `settings.spec.ts` (7-section order, no native-only controls, no external calls on open, ≥48 px targets, 320/390/430 px + 200% text no overflow, Escape focus return, 390×844 light/dark captures). `pnpm check` 0/0, 445/445 unit (42 suites), 51 precache (590.52 KiB), initial JS 55 kB gzip / 55 kB, WebKit `settings.spec.ts` 6/6 (17.0 s). Updated `docs/qa/M8.md`. |
| 2026-12-25 | Task 8.6 | Added `src/lib/ai/{providers,key-store,byok}.ts` (4 providers, Gemini key in `x-goog-api-key` header, strict HTTPS/no-userinfo/query/fragment custom URL validation, separate `bejonb-ai` IndexedDB key store, `ai_config` in `bejonb` `kv` outside snapshots, secret-free errors, CORS fallback message, 30 s timeout & abort), lazy `AiAssistantSheet.svelte` / `ByokSettings.svelte`, and Settings section 6 trigger. `pnpm check` 0/0, 444/444 unit (42 suites), initial JS 55 kB gzip / 55 kB, lazy `AiAssistantSheet` 10.56 KB, `SettingsOverlay` 14.62 KB, WebKit `ai.spec.ts` 1/1 (2.4 s). |
| 2026-12-25 | Task 8.5 + W09 | Added pure zero-network AI proposal modules (`types.ts`, `prompt.ts`, `parse-proposal.ts`, `validate-proposal.ts`, `apply-proposal.ts`) with W09 safety tightening (deletions unchecked by default with real local target, `needsAttention` for invalid/missing/no-op rows, 5–360 clamp, implicit group notice, stale-revision abort, fixed Android execution order) and `ProposalChecklist.svelte` / `ZeroKeyPanel.svelte`. Zero bytes added to initial shell JS. |
| 2026-12-25 | Task 8.4 + W08 | Added `reminderDue`/`createReminderNotifier` (`reminder.ts`), lazy `buildDemoSnapshot`/`switchDemoSnapshot` (`demo/seed.ts`), `readDeviceRecord`/`writeDeviceRecord` (`db.ts`), `ReminderBanner.svelte`, 4-step skippable `Onboarding.svelte`, and `InstallHint.svelte`. Wired reminder switch, onboarding replay, install hint, and isolated demo mode in `SettingsOverlay.svelte`. Fixed non-reactive `demoActive` state. |
| 2026-12-25 | Task 8.3 | Built `download.ts`, `service.ts` (`exportSnapshot`, `prepareImport`), `Repository.exportSnapshot`/`replaceSnapshot` (atomic single snapshot write with rollback), `BackupPreviewSheet.svelte` (4 live counts, preference & empty-category notices, no destructive default), and `BackupPanel.svelte` under Settings section 6 (`داده‌ها و حریم خصوصی`). |
| 2026-12-25 | Task 8.2 | Added pure backup codec (`schema.ts`, `migrations.ts`, `validate.ts`, `merge.ts`) with exact 16 MiB UTF-8 byte guard, v1–v3 Kotlin defaults & priority aliases, unknown-key tolerance, LWW tie-keeps-local merge & tombstones, and idempotent `resolveIncomingPreferences`. Added `backup-v{1,2,3}.json` fixtures and `backup-codec.test.ts` (6 tests). |
| 2026-12-25 | Task 8.1 W6 | Added section 7 (`راهنما و درباره بجنب`) → `به‌روزرسانی بجنب` in `SettingsOverlay.svelte`, consuming `updateReady` (`به‌روزرسانی آماده‌ای نیست` read-only until waiting, then `نسخه جدید آماده‌ست` with `تازه‌سازی` flushing repository before `activateUpdate()` and `بعداً` deferring for the session). Completes Task 8.1 W1–W6. |
| 2026-12-25 | Task 8.1 W5 | Exposed `notificationStatus` and `requestNotificationPermission` in `notifications.ts`, added section 2 sound controls (`صدای پس‌زمینه`, `جلوه‌های صوتی`, conditional `زنگ پایان تمرکز`) and section 4 (`یادآوری و اعلان‌ها` status + explicit `اجازه دادن`) in `SettingsOverlay.svelte`. No audio fetch/play on render; `audio-budget.test.ts` green. |
| 2026-12-25 | Task 8.1 W4 | Added `OccasionCategories.svelte` under section 3 (`تقویم و مناسبت‌ها`) with live count summary, removed `categories` from `bejonb.calendar.view` session storage, and made `calendarView.categories`/`toggleCategory` read/write `app.webPreferences.enabledOccasionCategories` via `Repository.updatePreference`. Vite split `occasions` into a shared 7.11 KB lazy chunk. |
| 2026-12-25 | Task 8.1 W3 | Added `loggedFocusMinutes` (`focus-goal.ts`), Today daily focus progress (`تمرکز امروز · N از هدف دقیقه`), section 1 planner rows (`فقط وظایف ضروری`, `جای دکمه افزودن`, `جعبه مرور`), section 2 `هدف تمرکز روزانه` (0–720 Persian/ASCII input + clear), and `REVIEW` mode gating in `PlanToolbar` (auto-reset to `LIST` when off). Seeded `reviewBoxEnabled: true` in Review/Plan E2E specs. |
| 2026-12-25 | Task 8.1 W2 | Extracted `applyTheme` (`src/lib/theme/apply-theme.ts`), added `theme-runtime.svelte.ts` (`applyPreferences`, `watchPreferences`), applied preferences before mount in `main.ts`, wired `reducedMotion()` in `App.svelte` pager, and built lazy `SettingsOverlay` / `ThemeChoice` / `AccentChoice` (4.60 KB gzip). Flushed `updatePreference` immediately to IndexedDB. |
| 2026-12-25 | Task 8.1 W1 | Added additive `dailyFocusGoalMinutes` (`null` wire default, `0` first-run), `UniversalPreferences` alias, strict runtime validator `src/lib/settings/preferences.ts` (`toWebPreferences`, `mergeStoredPreferences`, preserving native-only Android fields and unknown categories), `Repository.updatePreference` with per-field abort rollback, and `app.webPreferences`. |
| 2026-12-25 | Task 7.3 + W07 | Built lazy 1080×1440 study story card (`story-data.ts`, `story-render.ts`, `StudyStoryOverlay.svelte`) with honest `تمرکز ثبت‌شده` vs `زمان وظایف انجام‌شده` labeling, `بدون برنامه` empty state, 3 palettes, wrapping, and Web Share / PNG download fallback. Lazy-loaded `ScopeDialog` in `App.svelte` (dropped `Sheet` from initial shell), reducing initial JS from `55.38 kB` to **`52.52 kB gzip`** / 55 kB. |
| 2026-12-25 | Task 7.2 + W06 | Built lazy `/analytics` (`Analytics`, `FocusRhythm`, `ActivityHeatmap`, `WeeklyReflection`, `SubjectProgressList`, `MockResults`, `MockResultEditor`, `analytics-view.svelte.ts`) with empty states, heat detail, Persian-decimal manual mock results, and strict repository `saveMockResult` validation (`0..100` finite, non-blank title). Initial JS 54.97 kB gzip / 55 kB; lazy `Analytics` 6.07 KB / 20.00 KB. |
| 2026-12-25 | Task 7.1 | Ported `WeeklyInsightEngine.kt` (`weekly-insight.ts`), `StudyRhythmEngine.kt` (`study-rhythm.ts`), and web-only projections (`analytics.ts`: `subjectProgress`, `mockResultsSummary`) using explicit IANA timezones, exact upstream thresholds, and 8×7 Saturday-first heatmap. Pinned 3 Android sources (59 total manifest entries). |
| 2026-12-25 | Task 6.3 | Added local Blob attachment service (`attachments.ts`: validation, 1600 px / 50 MP / 600 KB–2 MB JPEG ladder, IndexedDB round-trip, unreferenced GC), `ReviewPhoto.svelte` (lazy object URL + revoke + honest missing fallback), and `PhotoField.svelte`. Wired into `ReviewCardEditor` (with orphan cleanup on cancel/error) and `ReviewSession`. Zero schema bump; backup JSON never stores blobs. |
| 2026-12-25 | W05 | Separated «وظایف مروری» from «کارت‌های مرور» in `ReviewMode.svelte` and added transactional `toggleReviewFlag` + `scheduleReviewFollowUp` in `task-actions.ts` (`+1/3/7/14/30` day `rev-` one-off, `P4`, `10–30` min clamp, single `مرور: ` prefix, unchanged source date, full undo, unpin never deletes). |
| 2026-12-25 | Task 6.2 | Added `REVIEW` («جعبه مرور») as the 4th Plan mode (`ReviewCountBadge`, `ReviewCardEditor`, `ReviewSession`, `ReviewMode`), `repository.reviewErrorCard` (SM-2 + rollback), and episode-deduplicated `review-notifier.ts` using `showNotification`. Frozen session queue, no answer text in card list, per-card grading guard, and soft delete. Updated `plan.spec.ts` mode count 3→4. |
| 2026-12-25 | Task 6.1 + W04 | Ported literal `Sm2Scheduler.kt` to `sm2.ts` and `review-selectors.ts` (`reviewCard`, `isDue`, `dueCards`, `reviewCount`) anchoring overdue intervals on `addDays(today, newInterval)` (W04). Pinned `Sm2Scheduler.kt` and `Sm2SchedulerTest.kt` (56 total manifest entries) and added `sm2-cases.json`. |
| 2026-12-25 | Task 5.3 + W03 | Pinned 7 Android `.m4a` assets under `public/audio/` (54 total manifest entries), added precached `public/focus-media.json` (audio stays runtime-only), and built injectable `audio-player.ts`, `wake-lock.ts`, `notifications.ts`, `focus-notification.ts`, and `focus-media.ts`. Wired lazy ambient & explicit-permission controls in `PomodoroLauncher` and wake lock / MediaSession / chime / live notify in `FocusOverlay`. `audio-budget.test.ts` and `sw.js` no-`.m4a` checks passed. |
| 2026-12-25 | Task 5.2 + W02 | Built lazy-loaded `focus-view.svelte.ts`, `FocusRing`, `PomodoroLauncher` (explicit labels, 4 classic rounds = ۱۰۰ دقیقه تمرکز), `FocusCompleteDialog`, `FocusMiniBar` (persistent above Dock across tabs), and `FocusOverlay` (pause/resume, +1/+5, skip break, early-finish/cancel confirmations). Wired executable next-action (`شروع تمرکز`, conditional `عوض کن` via `rankTodayActions`) and free start (`تمرکز آزاد`) on Today. Initial JS stays at 53.99 kB gzip / 55 kB. |
| 2026-12-25 | Task 5.1 + W01 | Added pure deadline-anchored focus machine (`focus-timer.ts`), recovery store (`focus-store.ts`), and sibling-key atomic IndexedDB focus persistence (`db.ts`, `repository.ts`) preserving bare snapshots and backup v3. Supports all-or-none W01 unlinked free Pomodoro across midnight, deterministic log IDs, 60s early-finish guard, phase advance with long-break `sessionId` rotation, atomic rollback/retry, and invalid-record cleanup. Pinned `FocusSessionRecovery.kt` (47 manifest entries). |
| 2026-12-25 | Full-app audit | Reviewed source at `d4a31f1` and 21 Android + 9 WebKit frames. Only plan, spec and STATE changed. Checked task IDs, screenshot coverage, internal links, Bash syntax and `git diff --check`. Public Android raw-color check clean. `./gradlew :core:domain:test :app:testPublicDebugUnitTest :app:lintPublicDebug --no-configuration-cache` succeeded with up-to-date test tasks. No new Web run or device QA. |
| 2026-12-25 | Settings planning | Audited public Settings and preference consumers at `ce7da8b`. Updated only the plan, spec and STATE. Python checked 25 DataStore keys, 15 existing backup fields, 70 local links/anchors and 20 unique M8 commit messages. `bash -n` checked gate syntax. No app builds or runtime QA. |
| 2026-12-25 | QA policy | Updated the plan, spec and M0–M9 checklists. Docs only. Python checked 84 local links and anchors, 14 pending device rows and unchanged Task 5.1. `zsh -n` verified the QA command syntax. No new milestone or device results. |
| 2026-12-25 | Task 4.3 | Added RFC 5545 `.ics` export (`buildDayIcs`, `validIcsEvents`, `shareOrDownloadIcs`) with CRLF, escape-before-fold, UTF-8 code-point-safe 75-octet folding, explicit IANA timezone conversion, Web Share cancel/fallback, and `CalendarSyncSheet` wired from `CalendarHeader` and `DaySheet`. Lazy `Calendar` chunk is 14.19 KB gzip / 20.00 KB. |
| 2026-12-25 | Task 4.2 | Built the Calendar screen (`CalendarHeader`, `OccasionLegend`, `MonthGrid`, `DaySheet`, `Calendar`, `calendar-view.svelte.ts`) with all three calendar systems, Saturday-first roving keyboard grid, category filters, holiday text marks, day details reusing `visibleToday`, and direct add via the shared `TaskEditorSheet`. Lazy `Calendar` chunk is 12.32 KB gzip / 20.00 KB. |
| 2026-12-25 | Preview deploy + M0 Lighthouse + Safari | Created Cloudflare Pages project `bejonb` (`bejonb.pages.dev`; deleted temporary `bejonb-web`), deployed preview `1f88a061` / alias `exp-codex-monorepo.bejonb.pages.dev` (`87bebcb`). Live `curl` (HTTP 200, CSP, `nosniff`, `sw.js` no-cache), live WebKit offline reload (SW active/controlling, 0 errors), Lighthouse mobile (Perf 95, A11y 100, BP 100, LCP 1.9 s, CLS 0, TBT 80 ms), and manual macOS Safari 390×844 Responsive Design Mode (RTL, Estedad font, dock + right `+` FAB, switching to «برنامه‌ریز», offline launch; 2 benign preload-timing warnings) all passed. Physical iPhone checks remain deferred to M9 RC (friend's iPhone). |
| 2026-12-25 | Task 4.1 | Ported occasions, Iranian official holidays and the tri-calendar month builder (`monthDays`, `occasionsOn`, `filterOccasions`, `officialHolidayTitle`, `isRedDay`) with compile-time-imported, runtime-validated `occasion-data.json` (221 occasions, 54 holidays) and 3 newly pinned Android sources (46 total manifest entries). M3 preview deployment and physical iPhone acceptance were explicitly deferred on 2026-12-25. |
| 2026-12-25 | Task 3.3 | Plan previews overdue and over-cap moves that fit existing loads, opens the next projected task, and supports multi-select with atomic moves and one undo per batch. Recurring scopes protect tracked history. Local preview and applied-result captures are documented in the M3 checklist. |
| 2026-12-25 | Task 3.2 | Plan has list, selected-month calendar and board views with four timeframes, group filters and session-persisted controls. Day caps and undo use the repository. Plan rows reuse the shared task editor and occurrence actions. Burnup shows cumulative planned and completed minutes. |
| 2026-12-25 | Task 3.1 | Ported the pure plan, next-action and backlog projections and pinned eight Android sources. Today delegates ranking and uses the full task list for prerequisite lookup. M2 preview deployment and physical iPhone acceptance were explicitly deferred by the product owner. |
| 2026-12-25 | Task 2.5 | Today supports group management, assignment and filtering, and a primary goal countdown. Group edits preserve IDs, and deleted groups display «عمومی» on existing tasks. Goal changes and aborted saves preserve the primary-countdown invariant. M2 deployment and device checks are tracked in `docs/qa/M2.md`. |
| 2026-12-25 | Task 2.4 | Scoped recurring edits, deletes, completion and next-day snooze use serialized repository writes with captured inverses. Today has recurrence controls, a scope chooser, directional swipes and an accessible action tray. A shared six-second undo queue handles dismissal, expiry, overflow and safe coalescing. |
| 2026-12-25 | Task 2.3 | Added inclusive recurrence dates, skip and unskip, and pure scoped edits and deletes. The engine retains the existing ID for in-place saves and starts a new series at a cutoff after the anchor. The pinned Kotlin matrix covers 2,758 date/type pairs. Transactional writes and the scope UI belong to Task 2.4. |
| 2026-12-24 | Task 2.2 | Today and the dock open the Persian quick-add editor with live suggestions, typed picker fallbacks, clearing and reapplying overrides, and undo on save. Plain titles use the selected date. Existing tasks open with literal titles and stored fields. The 390×844 light/dark captures and keyboard verification use local WebKit. Detailed recurrence controls and edit scopes belong to Task 2.4. |
| 2026-12-24 | Task 2.1 | Ported the pure Persian task parser in Android precedence order. Pinned the parser and test sources, captured the full Kotlin output for 28 upstream inputs and 15 additional regressions, and verified the parser against them. The editor integration belongs to Task 2.2. The product owner deferred the physical iPhone M1 gate in `docs/qa/M1.md`. |
| 2026-12-24 | Task 1.6 | Today shows the selected-day agenda, progress, floor shield, Saturday-first week and expandable Jalali month. Dock quick-add and completion work with persisted undo and write-failure recovery. Read-only recurrence matching supports restored records. The native pager syncs with History. The local 390×844 screenshot was reviewed, including ASCII Gregorian digits and the pinned Android copy. M1 device acceptance remains open in `docs/qa/M1.md`. |
| 2026-12-24 | Task 1.5 | Shared native-modal Sheet with snap points, scrollable content, Back/Escape, focus wrapping and return, keyboard inset and reduced motion. SwipeRow provides an 88 px action tray, a keyboard alternative and cancellable 450 ms long press. Shared drag tracking defers capture past horizontal slop and clears stale release velocity. WebKit exercised the primitives in a test-only fixture. |
| 2026-12-24 | Task 1.4 | Persistent RTL shell with repository boot, History API tabs, overlay-first Back, focus return, a floating dock with scroll hysteresis, a separate FAB on the saved side, and keyboard/safe-area insets. Today is preloaded. Calendar, Plan and Analytics are distinct lazy route shells. The RTL dock uses the pinned Android labels «برنامه‌ریز» and «آمار» where the earlier plan used different words. Task 1.6 owns the FAB editor and swipe-to-snap tracking. |
| 2026-12-24 | Task 1.3 | IndexedDB v1 snapshot repository, serialized 150 ms writes, lifecycle flushes, retry after abort, live app-state adapter, and Android ordering. Added `fake-indexeddb` 6.2.9 and pinned three Android sources. Review grading, backup and demo switching extend the repository in their owning tasks. Task 1.4 will wire the shell to app-state boot. |
| 2026-12-24 | Task 1.2 | Gregorian date/week and IANA wall-time helpers, Jalali and tabular Hijri ports, Persian digit/duration formatting and directional isolation. Eight pinned Android source/test fixtures. The web helper additionally isolates ASCII-only numbers in Persian text as required by the plan. Captured the mixed-direction WebKit screenshot under the test runner’s output directory. Verification below. |
| 2026-12-24 | Task 1.1 + plan audit | Canonical wire records and pure constructors in `src/lib/domain/model.ts`, including Android priority normalization, split preference defaults and completion identity. Five Android source fixtures pinned to `2b6c62a`. Focused TDD run exited 1 with 31 assertion failures before the model existed, then exited 0 with 31 passing tests. Full checks below. |
| 2026-12-24 | Monorepo move | Moved the web PWA to `apps/web/` and CI to the repository root. From `apps/web/`, `pnpm check` reported 0 errors and 0 warnings, and `pnpm test` passed all 58 tests. |
| 2026-12-23 | Task 0.4 | Installable offline PWA shell. `src/lib/services/manifest.ts` (Bejonb name/short_name, fa/rtl, standalone/portrait, start_url `/today`, scope `/`, tokens theme `#0f121a` / background `#fbf8f7`, icons 180/192/512/maskable, shortcuts امروز `/today` + مرور برنامه `/plan`); iOS `<head>` metas in `index.html`; `VitePWA` 2.0.0 with `registerType: 'prompt'`, `injectRegister: false`, `navigateFallback: '/index.html'`, `skipWaiting: false`, `clientsClaim: true`, 13 unique precached shell entries, runtime CacheFirst only for future `/audio/` + `/images/`; `src/lib/services/pwa.ts` (`updateReady` writable, `registerServiceWorker` after load via `requestIdleCallback` fallback `setTimeout`, `activateUpdate` only on explicit call) wired in `src/main.ts`; `public/_redirects` (`/* /index.html 200`), `public/_headers` (self-only CSP/security headers, `sw.js` no-cache); `.size-limit.json` initial JS 55 KB / lazy chunk 20 KB / CSS 15 KB + `scripts/check-budgets.mjs` (first transfer ≤200 KB, lazy ceiling 30 KB) wired into `pnpm size`; `tests/e2e/{install,offline}.spec.ts`, `tests/unit/{pwa-config,pwa-service,audio-budget}.test.ts`, `docs/qa/M0.md`, `.github/workflows/lighthouse.yml`. Evidence: `pnpm check` 0/0; `pnpm test` 9 files / 58 tests; `pnpm build` OK (JS 51.83 kB / gzip 20.93 kB, CSS 17.40 kB / gzip 3.66 kB, workbox-window chunk 5.75 kB / gzip 2.36 kB; sw.js 13 precache entries 171.78 KiB); `pnpm size` initial JS 18.84 kB brotlied, lazy chunk 2.09 kB, CSS 2.77 kB, first transfer 92.43 KB; `pnpm test:e2e` 6 passed on `webkit-iphone` (offline reload + `/analytics` fallback 200). **External gates not run: Cloudflare preview deploy, physical iPhone checklist, Lighthouse mobile — rows in `docs/qa/M0.md` remain pending/not run.** |
| 2026-12-23 | Task 0.3 | Compositor-first motion kernel: `src/lib/motion/{spring.ts,motion-tokens.ts,waapi.ts,drag.ts}` (`springStep` semi-implicit Euler, fixed substeps ≤ 8 ms, frame clamp 64 ms, settle 0.001/0.01; `springToLinear` 40 monotonic `linear()` stops; `springDurationMs`; `springs` tokens; `rubberBand`; `shouldOpen`; `SPRING_FALLBACK_EASE`; `supportsLinearEasing`/`springEasing`; `play` catches `AbortError`; `reducedMotion()` reads media query + `setCalmMotion` at call time; `trackDrag` caches start, `will-change`, capture release, second primary `pointerdown` aborts prior gesture, teardown cancels). `Pressable.svelte` (scale 0.94 inline press, snappy WAAPI release, hover gated by `@media (hover: hover)`, no state writes on pointer events). Fixed plan/test CSS `linear()` regex from invalid `linear(0 0 ` to WebKit-verified `linear(0 0%, `. Demo button mounted in `src/App.svelte`. Evidence: `pnpm check` 0 errors/0 warnings; `pnpm test` 6 files / 41 tests passed; `pnpm build` OK (JS 48.78 kB / gzip 19.58 kB, CSS 17.40 kB / gzip 3.66 kB); `pnpm size` shell JS 17.66 kB brotlied (<55 kB), shell CSS 2.77 kB brotlied (<15 kB); `pnpm test:e2e` 2 passed on `webkit-iphone` (smoke + pressable; reduced-motion release transform `none` immediately). |
| 2026-12-23 | Task 0.2 | Theme extracted mechanically from `design/upstream/Theme.kt` (blob `fe93e634…`, 8 presets × 2 schemes × 24 roles, `surfaceContainerLowest` explicit for pulse / aliased to `var(--md-surface)` for 7 other palettes); `src/lib/theme/tokens.generated.{css,json}`, `tokens.ts#applyTheme` (OLED dark overrides only), `theme-contract.ts`; Estedad VF subset `public/fonts/estedad-variable-subset.woff2` = **67,412 bytes** (≤ 95 KB); `@font-face` with metric fallback (`size-adjust: 97%`) + single preload; icons/brand WebPs generated via sharp; `Icon.svelte` inline sprite with 32 original stroke icons; RTL shell with wordmark and walking-step mask. Evidence: `pnpm test` 4 files / 17 tests passed; `pnpm check` 0 errors/0 warnings; `pnpm build` ok (JS 40.11 kB, CSS 16.53 kB); `pnpm size` shell JS 14.55 kB brotlied / CSS 2.54 kB brotlied; `pnpm test:e2e` 1 passed (webkit-iphone). |
| 2026-12-23 | Task 0.1 | Strict Svelte/Vite skeleton + gates. Evidence: `pnpm check` 0/0; `pnpm test` 1/1; `pnpm build` ok; `pnpm size` JS 9.65 kB brotlied, CSS 115 B; `pnpm test:e2e` 1 passed on WebKit; CI workflow added. |
| 2026-12-23 | Task 0.0 | `docs/decisions/0001-platform.md` written; decisions confirmed by product owner. Plan header/§2/§11 updated. |

## Next action (exact)

Begin VP18 of the [1:1 Visual, Icon & Motion Parity Plan](../superpowers/plans/2026-12-25-bejonb-web-visual-parity-plan.md): Review card 3D flip reveal and distinct grade buttons.

## Verification status (latest run)

### Task 8.7 (W7) verification

- `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **445 passed** across 42 suites.
- `pnpm build && pnpm size` → exit 0, **51 precache entries (590.52 KiB)**, initial JS **55 kB gzip** / 55 kB, CSS **6.42 kB**, first transfer **129.45 KB** / 200.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts --workers=2 --retries=0` → exit 0, **6 passed** in 17.0 s.

### Task 8.6 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/byok.test.ts` → exit 1, missing `src/lib/ai/providers`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **444 passed** across 42 suites (8 new BYOK/isolation tests).
- `pnpm build` & `pnpm size` → exit 0, initial JS **55 kB gzip** / 55 kB, CSS **6.42 kB**, first transfer **129.45 KB** / 200.00 KB, lazy `AiAssistantSheet` **10.56 KB**, `SettingsOverlay` **14.62 KB**.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e ai.spec.ts --workers=2 --retries=0 --timeout=12000` → exit 0, **1 passed** in 6.2 s (`serviceWorkers: 'block'` + CORS preflight stub).

### Task 8.5 + W09 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/ai-proposal.test.ts` → exit 1, missing `src/lib/ai/prompt`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **436 passed** across 41 suites (3 new AI proposal + W09 tests).
- `pnpm build` & `pnpm size` → exit 0, **49 precache entries (553.01 KiB)**, initial JS unchanged at **54.90 kB gzip** / 55 kB.

### Task 8.4 + W08 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/reminder.test.ts` → exit 1, missing `src/lib/reminders/reminder`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **433 passed** across 40 suites.
- `pnpm build` & `pnpm size` → exit 0, **49 precache entries (553.01 KiB)**, initial JS **54.90 kB gzip** / 55 kB (moved `switchDemoSnapshot` into lazy `seed.ts` chunk at 0.86 KB), lazy `SettingsOverlay` **14.27 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e onboarding-reminder.spec.ts --workers=2 --retries=0` → exit 0, **1 passed** in 7.3 s (fixed `demoActive` reactivity in `SettingsOverlay.svelte`).

### Task 8.3 verification

- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e backup.spec.ts --workers=2 --retries=0 --timeout=10000` → exit 1, missing `داده‌ها و حریم خصوصی`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **430 passed** across 39 suites.
- `pnpm build` & `pnpm size` → exit 0, initial JS **54.61 kB gzip** / 55 kB, lazy `SettingsOverlay` **12.78 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts --workers=2 --retries=0` → **5 passed**; `backup.spec.ts` → **1 passed** in 6.5 s (updated disabled-confirm selector to exact label `یک روش انتخاب کن`).

### Task 8.2 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/backup-codec.test.ts` → exit 1, missing `src/lib/backup/schema`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **430 passed** across 39 suites (6 new backup-codec tests).

### Task 8.1 W6 verification

- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts -g "W6" --workers=2 --retries=0 --timeout=10000` → exit 1, missing `راهنما و درباره بجنب`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **424 passed** across 38 suites.
- `pnpm build` → exit 0, **48 precache entries (523.72 KiB)**.
- `pnpm size` → exit 0, initial JS **54.46 kB gzip** / 55 kB, initial CSS **6.42 kB gzip** / 15 kB, first transfer **128.91 KB** / 200.00 KB, lazy `SettingsOverlay` **7.45 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts --workers=2 --retries=0` → exit 0, **5 passed** in 7.3 s.

### Task 8.1 W5 verification

- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts -g "W5" --workers=2 --retries=0 --timeout=10000` → exit 1, missing `باران` radio option.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **424 passed** across 38 suites (including `audio-budget.test.ts`).
- `pnpm build` → exit 0, **48 precache entries (521.61 KiB)**.
- `pnpm size` → exit 0, initial JS **54.27 kB gzip** / 55 kB, initial CSS **6.42 kB gzip** / 15 kB, first transfer **128.72 KB** / 200.00 KB, lazy `SettingsOverlay` **7.04 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts focus-media.spec.ts --workers=2 --retries=0` → exit 0, **5 passed** in 7.7 s.

### Task 8.1 W4 verification

- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts -g "W4" --workers=2 --retries=0 --timeout=10000` → exit 1, missing `تقویم و مناسبت‌ها`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **424 passed** across 38 suites.
- `pnpm build` → exit 0, **47 precache entries (517.58 KiB)**.
- `pnpm size` → exit 0, initial JS **54.24 kB gzip** / 55 kB, initial CSS **6.42 kB gzip** / 15 kB, first transfer **128.70 KB** / 200.00 KB, lazy `SettingsOverlay` **6.03 KB**, `Calendar` **7.42 KB**, shared `occasions` **7.11 KB**.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts calendar.spec.ts --workers=2 --retries=0` → exit 0, **6 passed** in 10.0 s.

### Task 8.1 W3 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/focus-goal.test.ts` → exit 1, missing `src/lib/domain/engine/focus-goal`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **424 passed** across 38 suites.
- `pnpm build` → exit 0, **46 precache entries (515.32 KiB)**.
- `pnpm size` → exit 0, initial JS **54.22 kB gzip** / 55 kB, initial CSS **6.42 kB gzip** / 15 kB, first transfer **128.67 KB** / 200.00 KB, lazy `SettingsOverlay` **5.61 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts review.spec.ts review-photo.spec.ts plan.spec.ts --workers=2 --retries=0` → exit 0, **11 passed** in 20.2 s.

### Task 8.1 W2 verification

- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts --workers=2 --retries=0 --timeout=10000` → exit 1, missing `ظاهر و حرکت` button.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **423 passed** across 37 suites.
- `pnpm build` → exit 0, **46 precache entries (510.22 KiB)**.
- `pnpm size` → exit 0, initial JS **54.03 kB gzip** / 55 kB, initial CSS **6.42 kB gzip** / 15 kB, first transfer **128.49 KB** / 200.00 KB, lazy `SettingsOverlay` **4.60 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e settings.spec.ts navigation.spec.ts --workers=2 --retries=0` → exit 0, **8 passed** in 8.0 s.

### Task 8.1 W1 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/preferences.test.ts` → exit 1, missing `src/lib/settings/preferences`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **423 passed** across 37 suites (updated `model-defaults.test.ts` for additive `dailyFocusGoalMinutes: null` wire default / `0` first-run).
- `pnpm build` → exit 0, **44 precache entries (489.80 KiB)**.
- `pnpm size` → exit 0, initial JS **53.42 kB gzip** / 55 kB, initial CSS **6.42 kB gzip** / 15 kB, first transfer **127.87 KB** / 200.00 KB.

### Task 7.3 + W07 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/story.test.ts` → exit 1, missing `story-data` module.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **418 passed** across 36 suites.
- `pnpm build` → exit 0, **44 precache entries (486.29 KiB)**.
- `pnpm size` → exit 0, initial JS **52.52 kB gzip** / 55 kB (lazy-loading `ScopeDialog.svelte` removed `Sheet.svelte` from the initial shell), initial CSS **6.42 kB gzip** / 15 kB, first transfer **126.98 KB** / 200.00 KB, lazy `StudyStoryOverlay` **4.14 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e story.spec.ts --workers=2 --retries=0` → exit 0, **1 passed** in 5.8 s.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e repeat-task.spec.ts --workers=2 --retries=0` → exit 0, **4 passed** in 11.3 s (confirms lazy `ScopeDialog.svelte`).

### Task 7.2 + W06 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/analytics.test.ts` → exit 1, `saveMockResult` resolved without validating blank title / out-of-range score.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **412 passed** across 35 suites.
- `pnpm build` → exit 0, **38 precache entries (474.54 KiB)**.
- `pnpm size` → exit 0, initial JS **54.97 kB gzip** / 55 kB, initial CSS **6.87 kB gzip** / 15 kB, first transfer **129.87 KB** / 200.00 KB, lazy `Analytics` chunk **6.07 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e analytics.spec.ts --workers=2 --retries=0` → exit 0, **1 passed** in 7.1 s (first run hit strict-mode on `۳۵ دقیقه` matching 3 elements; scoped to `.first()`).

### Task 7.1 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/analytics.test.ts` → exit 1, missing `weekly-insight` module.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test tests/unit/analytics.test.ts` → exit 0, **0 errors/warnings**, **13 passed** (34 ms).
- Full `TZ=Asia/Tehran pnpm test` → exit 0, **411 passed** across 35 suites.

### Task 6.3 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/attachments.test.ts` → exit 1, missing `src/lib/services/attachments`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **398 passed** across 34 suites (4 new attachment tests).
- `pnpm build` → exit 0, **37 precache entries (453.50 KiB)**.
- `pnpm size` → exit 0, initial JS **54.66 kB gzip** / 55 kB, initial CSS **6.87 kB gzip** / 15 kB, first transfer **129.56 KB** / 200.00 KB, lazy `Plan` chunk **14.97 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e review-photo.spec.ts review.spec.ts --workers=2 --retries=0` → exit 0, **4 passed** in 9.6 s.

### W05 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/task-actions.test.ts` → exit 1, `scheduleReviewFollowUp is not a function`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **394 passed** across 33 suites.
- `pnpm build` → exit 0, **37 precache entries (447.45 KiB)**.
- `pnpm size` → exit 0, initial JS **54.65 kB gzip** / 55 kB, initial CSS **6.87 kB gzip** / 15 kB, first transfer **129.56 KB** / 200.00 KB, lazy `Plan` chunk **13.07 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e review.spec.ts --workers=2 --retries=0` → exit 0, **3 passed** in 9.0 s.

### Task 6.2 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/review-box.test.ts` → exit 1, missing `review-notifier` module.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **393 passed** across 33 suites.
- `pnpm build` → exit 0, **37 precache entries (444.34 KiB)**.
- `pnpm size` → exit 0, initial JS **54.35 kB gzip** / 55 kB, initial CSS **6.87 kB gzip** / 15 kB, first transfer **129.25 KB** / 200.00 KB, lazy `Plan` chunk **12.59 KB** / 20.00 KB.
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e review.spec.ts plan.spec.ts --workers=2 --retries=0` → exit 0, **7 passed** in 21.0 s.

### Task 6.1 + W04 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/sm2.test.ts` → exit 1, missing `src/lib/domain/engine/sm2`.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test` → exit 0, **0 errors/warnings**, **391 passed** across 32 suites (10 new SM-2 + W04 tests).

### Task 5.3 + W03 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/focus-media.test.ts` → exit 1, missing `focus-media` module.
- GREEN `TZ=Asia/Tehran pnpm test tests/unit/focus-media.test.ts` → exit 0, **5 passed** (5 ms).
- `pnpm check` → exit 0, **0 errors, 0 warnings**.
- `pnpm build` → exit 0, **37 precache entries (431.30 KiB)**. `! rg -n "\.m4a" dist/sw.js` → exit 0 (audio stays runtime-only).
- `pnpm size` → exit 0, initial JS **54.01 kB gzip** / 55 kB, initial CSS **6.87 kB gzip** / 15 kB; lazy chunks: `focus-media` 1.46 KB, `PomodoroLauncher` 1.96 KB, `FocusOverlay` 2.76 KB (budget 20.00 KB each).
- Full `TZ=Asia/Tehran pnpm test` → exit 0, **381 passed** across 31 suites (including `audio-budget.test.ts`).
- WebKit `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e focus-media.spec.ts focus.spec.ts --workers=2 --retries=0` → exit 0, **4 passed** in 13.6 s.

### Task 5.2 + W02 verification

- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e focus.spec.ts --workers=2 --retries=0 --timeout=10000` → exit 1, 3 failed (missing `عوض کن`, `شروع تمرکز`, `تمرکز آزاد`).
- GREEN `focus.spec.ts` → exit 0, **3 passed** in 9.5 s (W02 cycle/mini-bar/tab-switch/cancel, pause/resume deadline log, free Pomodoro launcher).
- Caught two real regressions in the full suite: `repeat-task.spec.ts` clicked row center behind the floating Dock (scrolled row to center in `drag()` + tightened `.today-view` gap); `bidi-preview.spec.ts` wrapped mixed title beside `.next-actions` (made `.next-copy` `flex: 1 0 100%`).
- `pnpm check` → exit 0, **0 errors, 0 warnings**.
- `TZ=Asia/Tehran pnpm test` → exit 0, **376 passed** across 30 suites.
- `pnpm build` → exit 0, **35 precache entries (425.50 KiB)**.
- `pnpm size` → exit 0, initial JS **53.99 kB gzip** / 55 kB, initial CSS **6.87 kB gzip** / 15 kB, first transfer **128.89 KB** / 200.00 KB; lazy Focus chunks: `FocusMiniBar` 0.81 KB, `PomodoroLauncher` 1.36 KB, `focus-view.svelte` 1.93 KB, `FocusOverlay` 2.47 KB (budget 20.00 KB each).
- Full WebKit suite → **53/54 passed** with zero retries (only `bidi-preview.spec.ts` failed by 4 px before the `.next-copy` fix); focused rerun of `bidi-preview.spec.ts repeat-task.spec.ts focus.spec.ts` → exit 0, **8 passed** in 16.1 s.

### Task 5.1 + W01 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/focus-timer.test.ts tests/unit/repository.test.ts` → exit 1, missing `focus-timer` module.
- GREEN `pnpm check && TZ=Asia/Tehran pnpm test tests/unit/focus-timer.test.ts tests/unit/repository.test.ts` → exit 0, **0 errors/warnings**, **32 passed** (11 focus-timer + 21 repository).
- Full `TZ=Asia/Tehran pnpm test` → exit 0, **376 passed** across 30 suites.
- `pnpm build` → exit 0, **28 precache entries (398.37 KiB)**.
- `pnpm size` → exit 0, initial JS **52.13 kB gzip** / 55 kB, initial CSS **6.83 kB gzip** / 15 kB, first transfer **126.99 KB** / 200.00 KB.
- Note: persisted `activeFocus` uses a sibling IndexedDB key (`${key}:focus`) written in the same `readwrite` transaction as the snapshot, keeping legacy bare snapshots and backup v3 wire DTO untouched.

### Task 4.3 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/ics.test.ts` → exit 1, missing `src/lib/services/ics`.
- GREEN `TZ=Asia/Tehran pnpm test tests/unit/ics.test.ts` → exit 0, **6 passed** (65 ms).
- `pnpm check` → exit 0, **0 errors, 0 warnings**.
- `TZ=Asia/Tehran pnpm test` → exit 0, **362 passed** across 29 suites.
- `pnpm build` → exit 0, **28 precache entries (396.42 KiB)**.
- `pnpm size` → exit 0, initial JS **51.48 kB gzip** / 55 kB, initial CSS **6.83 kB gzip** / 15 kB, first transfer **126.34 KB** / 200.00 KB, lazy `Calendar` chunk **14.19 KB** / 20.00 KB.
- Full `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e --workers=2 --retries=1` → exit 0, **51 passed** (48 first attempt, 3 flaky passed on retry #1: `calendar.spec.ts:83`, `plan.spec.ts:10`, `quick-add.spec.ts:123`; both new `ics-export.spec.ts` tests passed first attempt) in 1.3 min.

### Task 4.2 verification

- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e calendar.spec.ts --workers=2 --retries=0 --timeout=10000` → exit 1, 3 failed against placeholder `<h2>تقویم</h2>`.
- First GREEN run → exit 1, 3 failed on two test assumptions (exact Android label `'در این روز (تولد و درگذشت)'`, and Dey 1405 dates since `seed()` uses `2026-12-24`). Updated `calendar.spec.ts`.
- Focused GREEN `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e calendar.spec.ts --workers=2 --retries=0 --timeout=20000` → exit 0, **3 passed** in 11.6 s.
- `pnpm check` → exit 0, **0 errors, 0 warnings**.
- `TZ=Asia/Tehran pnpm test` → exit 0, **356 passed** across 28 suites.
- `pnpm build` → exit 0, **28 precache entries (390.23 KiB)**.
- `pnpm size` → exit 0, initial JS **51.18 kB gzip** / 55 kB, initial CSS **6.83 kB gzip** / 15 kB, first transfer **126.04 KB** / 200.00 KB, lazy `Calendar` chunk **12.32 KB** / 20.00 KB.
- Full `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e --workers=2 --retries=1` → exit 0, **49 passed** without retries in 1.2 min.

### Task 4.1 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/tri-calendar.test.ts` → exit 1, missing modules (`holidays`, `occasions`, `month-model`).
- First GREEN run → exit 1, 52 passed and 1 fixture expectation failed on `2026-06-25` (`IranianHolidays.kt` lists `1405/04/04` as «عاشورای حسینی», matching Android's official holiday table, while tabular Hijri yields `1448/01/09` / «تاسوعای حسینی»). After updating `occasion-cases.json` to match `IranianHolidays.kt`, `TZ=Asia/Tehran pnpm test tests/unit/tri-calendar.test.ts tests/unit/date.test.ts` → exit 0, 53 passed across 2 suites.
- `pnpm check` → exit 0, 0 errors and 0 warnings.
- `TZ=Asia/Tehran pnpm test` → exit 0, 356 passed across 28 suites.
- `pnpm build` → exit 0, 28 PWA precache entries / 339.07 KiB.
- `pnpm size` → exit 0, initial JS 51.14 kB gzip / 55 kB, initial CSS 6.83 kB gzip / 15 kB, first transfer 126.00 KB / 200.00 KB, largest lazy JS 10.96 KB / 20.00 KB.
- Fixture integrity → all 46 manifest entries matched pinned source bytes, Git blobs and SHA-256 hashes.

### Task 3.3 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/overdue-triage.test.ts` → exit 1, missing projection and batch module. GREEN the same command → exit 0, all 10 passed. A separate undo-queue regression failed before consecutive reviewed batches got independent inverses. The two focused unit files then passed all 16 tests.
- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e backlog-batch.spec.ts --workers=2 --retries=0 --timeout=10000` → exit 1, all 4 failed because the recovery and selection controls were absent. A gesture follow-up now waits for the date sheet to finish closing before the next hold. Separate WebKit regressions reproduced the transparent undo snackbar and unreadable text. The final run checks both the background and text colors.
- `pnpm check` → exit 0, 0 errors and 0 warnings. `TZ=Asia/Tehran pnpm test` → exit 0, all 337 tests passed across 27 suites.
- `pnpm build` → exit 0, 28 PWA precache entries / 339.07 KiB. `pnpm size` → exit 0, first transfer 126.00 KB / 200 KB, initial JS 51.14 KB gzip, initial CSS 6.83 KB gzip, Plan JS 9.87 KB gzip and largest lazy JS 10.96 KB gzip / 20 KB.
- Final `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e --workers=2 --retries=1` → exit 0, all 46 passed without retries in 1.1 min. The preview and applied screenshots both measure 390 × 844.
- Fixture integrity → all 43 manifest entries matched pinned source bytes, Git blobs and SHA-256 hashes. Recovery reuses the already pinned Android backlog and Today sources.
- The [M3 checklist](../qa/M3.md) records the local screenshot paths and preview checks. Device checks moved to [M9 RC](../qa/M9.md).

### Task 3.2 verification

- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e plan.spec.ts --workers=2 --retries=0 --timeout=10000` → exit 1, all 5 failed because the placeholder route lacked Plan controls and empty states. A follow-up recurring editor assertion failed because it showed the series date. It passed after opening on the selected occurrence.
- RED `pnpm test tests/unit/size-budget.test.ts` → exit 1, the checker accepted an individual file above 20 KB gzip. GREEN same command → exit 0, 1 passed. The previous aggregate Brotli check reported 21.79 KB against 20 KB. Budget enforcement now checks 20 KB gzip per lazy file and uses gzip for the initial JS and CSS limits, as written in the plan.
- The first full WebKit run → exit 1, 41 passed and dock-to-Plan navigation failed on both attempts. The pager now scrolls after the active panel renders. GREEN `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e navigation.spec.ts plan.spec.ts --workers=2 --retries=0` → exit 0, all 12 passed in 17.5 s.
- `pnpm check` → exit 0, 0 errors and 0 warnings. `TZ=Asia/Tehran pnpm test` → exit 0, all 326 tests passed across 26 suites.
- `pnpm build` → exit 0, 28 PWA precache entries / 323.51 KiB. `pnpm size` → exit 0, first transfer 125.29 KB / 200 KB, initial JS 50.44 KB gzip, initial CSS 6.82 KB gzip, Plan JS 5.35 KB gzip, largest lazy JS 10.97 KB gzip / 20 KB.
- Final `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e --workers=1 --retries=1` → exit 0, all 42 passed without retries in 1.6 min.
- Fixture integrity → all 43 manifest entries matched pinned source bytes, Git blobs and SHA-256 hashes.

### Task 3.1 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/{universal-plan,next-action,backlog}.test.ts` → exit 1, all 13 new checks failed before the projection exports existed. A follow-up test filtered by `legacy completed` failed when an earlier completed prerequisite was absent from the agenda.
- Kotlin 2.4.20 / JUnit 4.13.2 on the pinned sources → all 7 Android tests passed. Web comparisons passed for the captured day, burnup, next-action and backlog results.
- GREEN `TZ=Asia/Tehran pnpm test tests/unit/{universal-plan,next-action,backlog,today-selectors,recurrence}.test.ts` → exit 0, all 59 tests passed across 5 suites, including the 14 new checks.
- `pnpm check` → exit 0, 0 errors and 0 warnings. `TZ=Asia/Tehran pnpm test` → exit 0, all 325 tests passed across 25 suites.
- `pnpm build` → exit 0, 27 PWA precache entries / 303.40 KiB. `pnpm size` → exit 0, first transfer 123.58 KB / 200 KB, initial JS 43.56 kB Brotli, initial CSS 5.53 kB Brotli and lazy JS 17.13 kB Brotli combined.
- `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e today.spec.ts quick-add.spec.ts repeat-task.spec.ts --workers=1 --retries=1` → exit 0, all 15 passed without retries in 47.1 s.
- Fixture integrity → all 42 manifest entries matched pinned source bytes, Git blobs and SHA-256 hashes.

### Task 2.5 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/goals.test.ts` → exit 1, all 4 feature checks failed before the selectors existed. GREEN all 4 passed. A fifth aborted-write regression went red then green after preserving the old primary goal and group map on failure.
- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e subjects-goals.spec.ts --workers=1 --retries=0 --timeout=10000` → exit 1, the group-management entry was missing. The end-to-end workflow then passed, including 200% title truncation, reload, orphaned group fallback and the countdown on its target date.
- The first full WebKit run had 35 passes and 2 failures. Sheet keyboard focus now scrolls within the sheet body, and the Today error banner lets retry gestures reach the row. The focused group/goal workflow and 200% keyboard rerun both passed in 17.3 s.
- `pnpm check` → exit 0, 0 errors and 0 warnings. `TZ=Asia/Tehran pnpm test` → exit 0, all 311 tests passed across 22 suites.
- `pnpm build` → exit 0, 27 PWA precache entries / 301.85 KiB. `pnpm size` → exit 0, first transfer 122.94 KB / 200 KB, initial JS 42.95 kB Brotli, initial CSS 5.53 kB Brotli and lazy JS 17.18 kB Brotli combined.

- Final `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e --workers=1 --retries=1` → exit 0, all 37 passed without retries in 1.4 min.
- Fixture integrity → all 34 manifest entries match pinned source bytes, Git blobs and SHA-256 hashes.

### Task 2.4 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/task-actions.test.ts tests/unit/undo-queue.test.ts` → exit 1, all 12 new checks failed before the command and queue existed. GREEN all 12 passed with the 30 recurrence tests. A cleanup-on-destroy regression then went from one red check to green and brought the new unit count to 13.
- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e repeat-task.spec.ts --workers=4 --retries=0 --timeout=10000` → exit 1, 4 failed on the missing completion swipe, scope dialogs and recurrence editor. GREEN with 2 workers and a 25 s timeout → exit 0, all 4 passed in 12.0 s.
- The first full unit run caught a regression in the timing of forced snapshot capture. Restoring synchronous capture passed the focused regression, then `TZ=Asia/Tehran pnpm test` passed all 306 tests across 21 suites.
- `pnpm check` → exit 0, 0 errors and 0 warnings.
- `pnpm build` → exit 0, 21 PWA precache entries / 284.59 KiB.
- `pnpm size` → exit 0, first transfer 120.60 KB / 200 KB, initial JS 41.16 kB Brotli, initial CSS 5.29 kB Brotli and lazy JS 12.64 kB Brotli combined.
- The initial full WebKit run found a tray hit target available during the opening animation and a reduced-motion fixture that depended on WebKit preference emulation during pointer input. The tray now exposes actions when settled. The motion fixture supplies the preference at release and checks the transform and active animations during the click. The typed-date check confirms with Enter.
- Final `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e --workers=1 --retries=1` → exit 0, all 36 WebKit checks passed without retries in 1.4 min.
- Fixture integrity → all 33 manifest entries matched their SHA-256, Git blob and pinned source bytes. Task 2.4 reuses the pinned Android editor, swipe and MainActivity sources for scope labels, swipe direction and the six-second undo window.

### Task 2.3 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/recurrence.test.ts` → exit 1, 14 date and enumeration checks failed and 3 pinned parity checks passed before enumeration existed. GREEN same command → exit 0, 17 passed.
- RED same command with the scope tests → exit 1, 13 new checks failed and 17 passed. GREEN same command after skip and scoped changes → exit 0, 30 passed. All 30 also passed with `TZ=America/Los_Angeles`.
- Kotlin 2.4.20 / JUnit 4.13.2 on the pinned sources → 3 original Android tests passed. The JVM generated a 7 × 394 matrix, and the web engine matched all 2,758 date/type pairs.
- `pnpm check` → exit 0, 0 errors and 0 warnings. `TZ=Asia/Tehran pnpm test` → exit 0, 19 suites / 293 tests passed.
- `pnpm build` → exit 0, 21 PWA precache entries / 270.69 KiB.
- `pnpm size` → exit 0, first transfer 114.33 KB / 200 KB, initial JS 35.99 kB Brotli, initial CSS 4.84 kB Brotli and lazy JS 13.79 kB Brotli combined.
- `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e today.spec.ts quick-add.spec.ts --workers=1 --retries=0 --output=/private/tmp/bejonb-task23-webkit` → exit 0, all 11 passed in 34.2 s.
- Fixture integrity → all 33 manifest entries matched their SHA-256, Git blob and pinned source bytes.

### Task 2.2 verification

- RED `pnpm test tests/unit/task-draft.test.ts` → exit 1, all 6 tests failed before the draft functions existed. GREEN same command → exit 0, all 6 passed.
- RED `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e quick-add.spec.ts --workers=2 --retries=0 --timeout=10000` → exit 1, all 5 failed against the pre-task editor. The first green run with `--timeout=15000` passed all 5 in 15.7 s.
- The first full run exposed two fixture issues. The keyboard test now sends a viewport resize after app mount. The swipe test uses a plain title since the parser correctly consumes «امروز» as a date. An isolated rerun of both passed in 20.2 s.
- `pnpm check` → exit 0, 0 errors and 0 warnings. The type check verifies the mismatched field/value pair is rejected.
- `TZ=Asia/Tehran pnpm test` → exit 0, 18 suites / 263 tests passed.
- `pnpm build` → exit 0, 21 PWA precache entries / 270.61 KiB.
- `pnpm size` → exit 0, first transfer 114.29 KB / 200 KB, initial JS 35.93 kB Brotli, initial CSS 4.84 kB Brotli, lazy JS 13.79 kB Brotli combined. The editor chunk is 12.74 kB gzip.
- `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e --workers=1 --retries=1` → exit 0, 31 passed on the first attempt and 1 passed on retry in 2.0 min. The existing Pressable reduced-motion check saw its pressed scale after release on the first attempt. All five quick-add tests, including tabbing at 200% text with a simulated 170 px viewport inset and saving with Enter, passed on the first attempt.
- Reviewed the `quick-add-390x844-light.png` and `quick-add-390x844-dark.png` captures in `test-results/`. Both measure 390×844 and use the app's light/dark token sets.
- Fixture integrity → all 32 manifest entries matched their SHA-256, Git blob and pinned source bytes.

### Task 2.1 verification

- RED `pnpm test tests/unit/nlp.test.ts` → exit 1, 44 behavior checks failed and 1 fixture coverage check passed before the web parser existed.
- Kotlin 2.4.20 / JUnit 4.13.2 on the pinned sources → 15 original Android tests passed and 43 full result records captured. An additional temporary comparison against the same Kotlin parser matched 1,714 of 1,714 inputs.
- GREEN `pnpm test tests/unit/nlp.test.ts` → exit 0, 45 passed. Family runs passed 14 recurrence, 5 duration, 4 explicit-time, 11 date, 2 fuzzy-time and 4 priority checks.
- `pnpm check` → exit 0, 0 errors and 0 warnings.
- `TZ=Asia/Tehran pnpm test` → exit 0, 17 suites / 257 tests passed.
- `pnpm build` → exit 0, 21 PWA precache entries / 239.14 KiB.
- `pnpm size` → exit 0, first transfer 113.48 KB (200.00 KB limit), initial JS 35.33 kB Brotli, initial CSS 4.82 kB Brotli and lazy JS 5.35 kB Brotli combined.
- `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e --workers=1 --retries=1` → exit 0, 26 passed and 1 flaky in 53.4 s. The existing Pressable reduced-motion check saw the pressed scale after release on its first attempt and passed on retry.
- Fixture integrity → all 31 manifest entries matched their SHA-256, Git blob and pinned source bytes.

### Task 1.6 verification

- RED `TZ=Asia/Tehran pnpm test tests/unit/today-selectors.test.ts` → exit 1, all 15 failed before the selector existed. Repository regressions filtered by `Today creation|prior one-off` → 2 failed before repair, then both passed. `pnpm test:e2e today.spec.ts --workers=4 --timeout=8000` → exit 1, all 6 failed on the pre-task shell.
- GREEN `TZ=Asia/Tehran pnpm test tests/unit/today-selectors.test.ts` → exit 0, 15 passed. The final WebKit run below passed all six Today tests. Mobile WebKit lacks Playwright wheel input, so the pager test uses real native `scrollTo` and asserts IntersectionObserver-driven navigation. Physical touch swipe and hardware/software keyboard checks remain in the device checklist.
- `pnpm check` → exit 0, 0 errors and 0 warnings.
- `TZ=Asia/Tehran pnpm test` → exit 0, 16 suites / 212 tests passed.
- `pnpm build` → exit 0, 21 PWA precache entries / 239.14 KiB. Shell and Today JS total 39.42 kB gzip and the lazy editor is 3.15 kB gzip.
- `pnpm size` → exit 0, first transfer 113.48 KB, initial shell + Today JS 35.33 kB Brotli, initial CSS 4.82 kB Brotli and lazy JS 5.35 kB Brotli combined.
- `PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413 pnpm test:e2e --workers=1 --retries=1` → exit 0, 27 `webkit-iphone` tests passed without retries in 53.5 s, including offline creation and reload. The preceding full run had 25 passes and two navigation locator failures because the Today empty state adds another Add button. Scoping those checks to the dock FAB fixed both.
- Fixture integrity → all 29 manifest hashes matched, including byte-for-byte verification of 25 Android fixtures from `2b6c62a`.

## Environment

- Node `v22.23.1`, npm `10.9.8`, pnpm `10.34.10` (at `~/.local/bin`; `export PATH="$HOME/.local/bin:$PATH"` in new shells).
- Dev deps: `fake-indexeddb` 6.2.9 for repository tests, `@types/node`, `sharp`, `vite-plugin-pwa` 2.0.0, `workbox-window` 7.4.1 (direct peer for the virtual register module, added in Task 0.4). `tsconfig.json` has `resolveJsonModule: true` and `types: ["vite/client", "node"]`; `src/vite-env.d.ts` declares `*.svelte`.
- Playwright WebKit 2413 was installed for Task 1.1 in the temporary cache `/private/tmp/bejonb-playwright-2413`. Web CI lives at `../../.github/workflows/web-ci.yml` and has not run on GitHub from the new location.
- Reproducible asset scripts (all run from project root):
  - `node scripts/extract-theme.mjs` regenerates `src/lib/theme/tokens.generated.{css,json}` from `design/upstream/Theme.kt`.
  - `scripts/subset-font.sh [pyftsubset]` regenerates the Estedad subset; `fonttools` + `brotli` are NOT installed globally — a temp venv exists at `/private/var/folders/v4/x_005k0s2z741jq2nwmjnxf00000gn/T/opencode/fontenv` (`bin/pyftsubset`), or recreate with `python3 -m venv ... && pip install fonttools brotli`.
  - `node scripts/generate-assets.mjs` regenerates icons + walking-steps WebP via `sharp`.
- Upstream copies: `design/upstream/Theme.kt`, `design/upstream/estedad_vf.ttf`, `docs/brand/{bejonb_logo_color.png,img_walking_steps.png}` with hashes/blobs in `design/upstream/MANIFEST.json` (Android oracle `../android`; upstream copies pinned to `2b6c62a`).
- Web project root: `apps/web/` from the monorepo root.

## Open questions/blockers

- R16 currently starts tours for the four dock tabs. Modal-owner entry points and Settings replay still need implementation and fresh-profile coverage. R17 still needs installed-related-web-app detection. The WebKit and Chromium checks recorded in M9 cover the install paths exercised locally.
- R18 release sign-off requires performance work, a separately authorized matching preview, Safari interaction traces and the physical iPhone pass.

- M9 accessibility requires an axe runner. `@axe-core/playwright` is absent from `package.json`. Use an externally provisioned runner without changing project dependencies. Keep the gate pending until verified. This does not block Task 5.1.

- Cloudflare Pages project `bejonb` uses production `https://bejonb.pages.dev`. Record outstanding Mac results in the milestone files. No iPhone, Xcode or Simulator is required for M4–M8 on the M1 Mac (7.5 GiB free).
- Recovery proposes overdue one-offs and today’s capacity overflow. It keeps tasks that cannot fit within the seven-day window. Batch selection keeps one occurrence per series at a time, and broad recurring scopes are disabled when they would detach tracked work or reanchor to an invalid date.
- The design spec has no §5.3 text table. Task 1.6 used the pinned Android Today copy and scope decisions recorded in the plan.
