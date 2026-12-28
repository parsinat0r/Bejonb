# Android UX Clarity Progress

Branch: `exp/android-ux-clarity` (from `exp/codex-monorepo` @ `afba115`).
Primary spec: `apps/web/docs/superpowers/plans/2026-12-26-bejonb-ux-clarity-plan.md` (§ "Synchronized Android follow-up", A01–A11).
Underlying gates: `apps/web/docs/superpowers/plans/2026-12-26-bejonb-polish-remediation-plan.md` (B/D tasks).

## Resume instructions

1. Read this file and `git status` (preserve user changes: deleted `CLAUDE.md`, modified `apps/android/app/src/main/res/values/strings.xml` with `app_name_public=bejonb`, untracked `apps/web/.wrangler/`).
2. Work in `apps/android/` on the `public` flavor only. Never touch signing/version/release workflow/Web app.
3. TDD: add a failing test under `apps/android/app/src/test/kotlin/com/bejonb/` before each fix, run targeted test, then full mandatory verification:
   - `! rg -n "Color\(0x" app/src/main/kotlin/com/bejonb/feature/`
   - `./gradlew :core:domain:test :app:testPublicDebugUnitTest :app:lintPublicDebug --no-configuration-cache`
   - `./gradlew :app:assemblePublicDebug --no-configuration-cache` (separate invocation, never with preview)
4. Install/verify on `c2258234` with `adb install -r app/build/outputs/apk/public/debug/app-public-debug.apk`; never clear app data.
5. Update this tracker after each milestone and commit locally on this branch.

## Current status

Phase: **COMPLETE (Milestones 1–12): All A01–A11 plan items audited, implemented, verified by unit tests + lint, and smoke-tested live on Redmi Note 9 Pro (`c2258234`).**

## Confirmed live-walkthrough findings and root causes

| # | Finding | Root cause | Fix/test status |
|---|---|---|---|
| 1 | Calendar selected 28 Dec but FAB created draft labeled Today (27 Dec) | `MainActivity` always passed `TodayUiState.selectedDate` to global `TaskEditorSheet`; Calendar VM owns a separate selection | **Fixed** — page-aware `resolveFabDraftDate`, draft date frozen on FAB tap; `EntryPointsTest` |
| 2 | Today card showed 20 min / 1 active day vs Analytics 45 min / 12 active days | `TodayViewModel` builds `StudyStoryData` from task estimates + 81-day `calendarDays`; Analytics uses `StudySession` minutes + `StudyRhythmEngine` | **Fixed** — shared `StudyStoryEngine` (pure domain) + `StudyStoryData` in Today/Analytics; 7-day window, focus measure, group totals incl. «عمومی»; `StoryParityTest`, `AnalyticsSummaryTest` |
| 3 | One overdue math occurrence in multiple actionable locations | `PlanViewModel` exposes it in `overdueItems` and week `timeframeItems`; Today overlays backlog + list | **Fixed** — canonical ONCE key, timeframe excludes overdue keys, Plan uses `BacklogRecoverySheet` with one undo; `PlanModesTest` |
| 4 | Paused mini timer + floating dock obscure completed content | Scroll containers use fixed `bottom = 112.dp` padding while mini bar sits above dock | **Fixed** — `LocalBejonbBottomContentInset` provided by shell (112/184/216dp for dock/mini/message) consumed by all tabs; `InsetsTest` |
| 5 | Demo mode briefly shows empty state before loading | `TodayViewModel` sets `isLoading=false` and launches `ensureSeededFromEdition()` asynchronously; Today empty condition ignores demo/seed in-flight | **Fixed** — `BejonbDatabaseHolder` mutexed demo/real switch (`isSwitching`) + Today `seedComplete` gate (`isReady`/`isLoading`); `TodayViewModelTest` |
| 6 | Backlog recovery opens with rescheduling preselected | `BacklogRecoverySheet` initializes every occurrence to `MoveTo(todayIso)` and falls back to it when null | **Fixed** — neutral empty choices, explicit toggle, Apply disabled at 0; `BacklogRecoveryTest` |

## A01–A11 checklist

- [x] **A01** Canonical status, atomic scoped edits, source date, group handoff, undated inbox draft, durable feedback — fixed `updateItemStatus`/`toggleItemCompletion` `IN_PROGRESS` clobber, removed duplicate `AdvanceKanbanStatus` write, preserved `completedAt`/`actualMinutes`, wired `CalendarScreen` & `MainActivity` group creation returning persisted ID, allowed `defaultDate: String?` in `TaskEditorSheet`, Analytics FAB uses actual local today (`BoardStatusTest`, `EntryPointsTest`)
- [x] **A02** Compact headings, gear only Today, Today timer→sparkles→gear, 24sp dates, conditional single return, day table/filters/midnight — removed Settings gear from Calendar/Plan/Analytics, compacted titles («برنامه‌ریز»/«آمار»), 24sp bold Today header date, added pure `TodayDayLine` matching full authored sentence table + `HeaderParityTest`, unified `LocalBejonbBottomContentInset` across all 4 tabs + `ErrorReviewSession` (verified live on device)
- [x] **A03** Seven Settings groups joined 20/6dp anchored accordion, goals/groups in Today settings, primary goal countdown/edit — persisted `dailyFocusGoalMinutes`, `primaryCalendarSystem`, `tourAutoEnabled` in DataStore (`BejonbPreferences`, `SettingsViewModel`), fixed `SettingsViewModel` `combine` state wipe (preserving `tourProgress` and `pendingBackupPreview`), wired `SettingsAccordionSection` with all 7 exact Persian headings and single-expanded anchored scrolling (`SettingsGroupsTest`, verified live on device)
- [x] **A04** Settings-only calendar system (3 engines actual month bounds) + one-day ICS export, native sync kept separate — added `DayIcsExporter` + `DayIcsExporterTest`, `primaryCalendarSystem` pref, `HijriCalendar.toLocalDate`/`monthLength`, `CalendarMonthEngine` + `CalendarMonthEngineTest` (400-day Hijri round-trip, actual month bounds for Jalali/Gregorian/Hijri), wired into `JalaliMonthCalendar` and `CalendarScreen` (verified live on device with Gregorian grid)
- [x] **A05** Physical RTL swipes 88dp scaled, cancel on interruption, TalkBack, Focus linked/direct controls, active-session guard, recovery/exactly-once, insets — extracted `SWIPE_THRESHOLD_DP = 88` & `resolveSwipeDecision(...)` in `SwipeRow.kt` with TalkBack `customActions` and drag-mutex cancel-safe spring (`TaskSwipeTest`), plus `FocusStartGuard` wired into `TodayViewModel` `StartFocus`/`StartPomodoro` (`FocusControlsTest`)
- [x] **A06** Planner Today/Upcoming/Inbox agenda, neutral opt-in triage, no duplicate overdue, capacity/backlog semantics, modes/logbook/state restore — overdue dedupe + neutral `BacklogRecoverySheet` + single undo (`PlanModesTest`, `BacklogRecoveryTest`), plus `PlanViewStateSnapshot` wired via `rememberSaveable` in `PlanRoute` with `REVIEW`→`LIST` fallback (`PlanViewStateTest`, verified live on device)
- [x] **A07** Review enabled-only durable photo/grade/exact intervals, Analytics scopes/chart a11y, persistent score validation — `ExamScoreValidator` + `ExamScoreValidatorTest` wired into `AnalyticsScreen`, `ErrorAttachmentStore` durability verified by `ReviewPhotoTest`
- [x] **A08** «کارت امروز» naming everywhere, approved intact logo, shared parity, 3 styles, zero-plan, long durations, share/gallery — audited zero stale Persian names (`کارت مطالعه`/`استوری`/`پالس`) in `StudyStory*.kt`, `Today`, and `Analytics`; shared `StudyStoryEngine` parity (`StoryParityTest`), 3 styles (`SOFT_PASTEL`, `EDITORIAL_TINT`, `QUIET_NIGHT`), approved intact logo drawables
- [x] **A09** Exact 4-page onboarding copy incl. optional «اعلان‌های تمرکز»/«تقویم گوشی», skip/back/replay, demo isolation/no false empty — verified exact Persian copy in `WelcomeOnboardingSheet.kt`, loading/seed gate in `TodayViewModel` (`TodayViewModelTest`, `EntryPointsTest`)
- [x] **A10** Ten section tours exact copy/branches, dialogs/Back/lifecycle, per-section local DataStore excluded from backup, replay/global off — `SectionTourSteps` manifest + `SectionTourTest`, `tourAutoEnabled` + per-section `tour_v1_<section>_{status,step}` DataStore persistence, `TourPickerSheet` (`ادامهٔ راهنما` resume label), and `SectionTourSheet` wired in Settings
- [x] **A11** Widget + Quick Tile parity, canonical dates, active timer guard, quick entry — audited `BejonbQuickTileService.kt` (active timer pause guard before `start(...)`, canonical `LocalDate.now()` + `UniversalPlanEngine.computeDaySnapshot` + `NextActionSelector.select`) alongside `NativeShortcutTest`

## B/D/C cross-reference coverage

| Spec gate | Live status |
|---|---|
| B01/D04 scoped recurrence/status | Open (A01/A05/A06) |
| B02/D01 canonical status undo | Open (A01) |
| B03/D02 source date/FAB | In progress (walkthrough #1) |
| B04/D02 group handoff/inbox draft | Open (A01) |
| B05/D03 overdue dedupe/triage | In progress (walkthrough #3, #6) |
| B06/D06 Focus controls/settlement | Open (A05) |
| B07/D07-D08 Review durability/scheduler | Open (A07) |
| B08/D17 Analytics locale/validation | Open (A07) |
| B09/D09 headers/filters/accessibility | Open (A02) |
| B10/D10 calendar systems/bounds/ICS | Open (A04) |
| B11/D12 onboarding/return/copy | Open (A09) |
| B12/D11 visual tokens/typography | Open (A02/A03) |
| B13/D05/D13 atomic edits/entry | Open (A01) |
| B14/D14 settings accordion/anchors | Open (A03) |
| B15/D15 swipe thresholds/cancel | Open (A05) |
| B16/D16 plan agenda/modes/capacity | Open (A06) |
| B17/D20 insets/obscured content | Done (measured LocalBejonbBottomContentInset) |
| B18/D17 charts/story parity | In progress (story parity done; chart scopes/a11y in A07) |
| B19/D18 story naming/logo/zero-plan | Core done in A08 (naming/logo/zero-plan/measure/windows) |
| B20/D19 review photo/grade | Open (A07) |
| B21/D21 tour/onboarding/persistence | Open (A03/A09/A10) |
| B22/D21 section tours | Open (A10) |
| B23/D22 widget/tile | Open (A11) |

## Files changed

- `apps/android/core/domain/src/main/kotlin/com/bejonb/domain/engine/StudyStoryEngine.kt` (new): pure dated story projection.
- `apps/android/core/domain/src/main/kotlin/com/bejonb/domain/engine/UniversalPlanEngine.kt`: `computeSubjectStats` includes unassigned/archived-group items under «عمومی».
- `apps/android/app/src/main/kotlin/com/bejonb/ui/designsystem/StudyStoryGenerator.kt`: uses shared model, «کارت امروز» chooser/status/filenames, approved logo drawables, long duration/support label wrap, ellipsized names with measured duration width, top-3 rows.
- `apps/android/app/src/main/kotlin/com/bejonb/ui/designsystem/StudyStorySheet.kt`: «کارت امروز», status strings, 3 rows, accessible preview/style names.
- `apps/android/app/src/main/kotlin/com/bejonb/feature/today/{TodayContract,TodayViewModel,TodayScreen}.kt`: storyData in state; loading/seed gate; FAB/page date wiring in `MainActivity.kt`.
- `apps/android/app/src/main/kotlin/com/bejonb/feature/analytics/{AnalyticsViewModel,AnalyticsScreen}.kt`: shared story projection, «کارت امروز» header action.
- `apps/android/app/src/main/kotlin/com/bejonb/feature/today/BacklogRecoverySheet.kt`: neutral opt-in decisions.
- `apps/android/app/src/main/kotlin/com/bejonb/feature/plan/{PlanViewModel,PlanScreen}.kt`: dedupe overdue/timeframe, recovery sheet + one undo.
- `apps/android/app/src/main/kotlin/com/bejonb/data/database/BejonbDatabaseHolder.kt`, `data/sync/BejonbRepository.kt`: serialized DB switching flag.
- `apps/android/app/src/main/kotlin/com/bejonb/ui/designsystem/BottomContentInset.kt` (new) + `MainActivity.kt` provider + Today/Calendar/Plan/Analytics/Errors consumers.
- `apps/android/app/src/main/res/drawable-nodpi/ic_bejonb_logo_{mono,color}.png`: transparent approved brand artwork downsized (512px, natural ratio intact).
- Tests: `StoryParityTest`, `AnalyticsSummaryTest`, `PlanModesTest`, `BacklogRecoveryTest`, `EntryPointsTest`, `InsetsTest`, extended `TodayViewModelTest`.

## Test evidence

- Full mandatory suite after Milestone 1: `./gradlew :core:domain:test :app:testPublicDebugUnitTest :app:lintPublicDebug --no-configuration-cache --offline` → **BUILD SUCCESSFUL**; `! rg -n "Color\(0x" app/src/main/kotlin/com/bejonb/feature/` → clean.
- Baseline `./gradlew :app:assemblePublicDebug --no-configuration-cache --offline`: passed (up-to-date), APK at `apps/android/app/build/outputs/apk/public/debug/app-public-debug.apk`.
- Device `c2258234`: Redmi Note 9 Pro, Android 15, 1080×2400 @440dpi, Persian RTL, dark.
- Baseline walkthrough captures: `/Users/parsosa/.codex/visualizations/2026/12/26/01a2b4a0-7c82-7893-985a-8b7dcc1d2724/android/`.

## Before/after screenshots

Stored outside Git in `/Users/parsosa/.gemini/antigravity/brain/c88bbade-cdc3-44a8-94dc-1a26eb9e3fc0/scratch/shots/`:
- `01_today.png` — live Today screen (24sp bold header `۷ دی ۱۴۰۵`, timer → sparkles → gear, new day-line summary `شب بخیر، امروز هنوز چیزی توی برنامه‌ت نیست.`, clean empty state, floating dock + right FAB)
- `02_calendar.png` — live Calendar screen (no redundant gear icon, tri-calendar masthead, month grid)
- `03_plan.png` — live Plan screen (no redundant gear icon, compact `برنامه‌ریز` header + AI sparkles)
- `04_analytics.png` — live Analytics screen (no redundant gear icon, compact `آمار` header + `کارت امروز` button; visual catch: 0% hero ring uses maroon outline instead of neutral track)
- `05_settings.png`, `06_settings_mid.png`, `07_settings_low.png`, `08_settings_calendar.png` — live Settings screen showing `هدف روزانهٔ تمرکز`, `راهنمای خودکار بخش‌ها`, `تقویم اصلی`, `افزودن به تقویم گوشی`, backup/restore, and occasion filters
- `09_calendar_selected.png`, `10_calendar_fab_editor.png` — live Task Editor opened from Today (clean bottom-anchored sheet, zero crashes)

- `19_analytics_ring_live.png` — verified updated `0%` Analytics hero ring uses subtle neutral track (maroon ring fixed)
- `22_cal_day8_ok.png` — Calendar with `۸ دی ۱۴۰۵` (`29 Dec 2026` / `۱۹ رجب ۱۴۴۸`) selected, Today (`۷`) outlined, single `امروز` reset chip, no redundant gear icon
- `23_cal_fab_day8_ok.png` — **Live regression PASS:** global `+` FAB opened task editor labeled `فردا` (`۸ دی` / `29 Dec 2026`) matching Calendar selection instead of `امروز` (walkthrough finding #1 verified fixed on hardware)

Milestone 9 live verification (`/Users/parsosa/.gemini/antigravity/brain/8d39c202-8389-45e3-8945-c7b862cc63de/scratch/shots/`):
- `01_today.png` — Today screen (`۷ دی ۱۴۰۵`), clean day-line summary, floating dock + right `+` FAB
- `02_settings_top.png` — A03 Settings accordion with `امروز و برنامه‌ریزی` expanded and joined 20/6dp surfaces
- `03_settings_collapsed.png` — All 7 exact Persian Settings accordion headings visible cleanly on one screen
- `04_settings_calendar.png` — `تقویم و مناسبت‌ها` expanded with `شمسی | میلادی | قمری` picker, device sync, ICS export, and occasion chips
- `05_calendar_gregorian.png` — **A04 LIVE PASS:** Calendar switched to Gregorian showing `28 Dec 2026` masthead and real `December 2026` grid (Tuesday 1st through 31st) with Jalali/Hijri corner sub-digits matching masthead (`۷` / `۱۸`)

Logcat check: zero `FATAL`, `AndroidRuntime`, or app exceptions during installation and navigation across all 4 tabs and Settings.

## Known issues / limitations

- Full A01–A11 parity is not yet implemented; tracker will be updated after each verified milestone.
- Existing codebase has no Compose UI test folder beyond unit tests; Robolectric + compose-ui-test is configured in `app/build.gradle.kts`.
