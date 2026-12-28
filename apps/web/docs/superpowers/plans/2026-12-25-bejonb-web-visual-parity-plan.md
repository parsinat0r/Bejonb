# Bejonb Web · 1:1 Visual, Icon & Motion Parity Plan

**2026-12-25 · exp/codex-monorepo · Audit complete, implementation pending.** Start with VP01. One checkbox per independently verified commit. Keep M9.4 for the visually accepted candidate. No release or deploy is part of this audit.

## Evidence and scope

I opened the [branch preview](https://exp-codex-monorepo.bejonb.pages.dev/) in new browser contexts. HTTP 200, entry `/assets/index-DDRoPuWC.js`, also the local production entry. [Deployment record](../../progress/STATE.md#progress-log-newest-first) associates `cdb24d33` with `79556a8`. Web citations use `2e3a166`, the subsequent docs commit. No earlier Web screenshots were used.

- **W** paths start in `apps/web/src/`, **F** in `apps/android/app/src/main/kotlin/com/bejonb/feature/`, **D** in its sibling `ui/designsystem/`, **A** is `com/bejonb/MainActivity.kt`. Line numbers refer to the audit baseline. For example, `F today/TodayScreen.kt:1285–1361` means `git show 2b6c62a:app/src/main/kotlin/com/bejonb/feature/today/TodayScreen.kt | nl -ba | sed -n '1285,1361p'` at the repository root. The pinned tree predates the directory move. Use that tree for `D StudyStorySheet.kt` too, since the current copy has a later overflow fix.
- In citations that omit the directory, use the same directory as the preceding file or the task’s edit list. **R** names below mean `promo/real_shots/<name>.png`, local Redmi 1080×2400 references. I inspected the actual pixels. Compare within content bounds after excluding system bars, normalize by content width, then use Compose dp as CSS px at 100% and convert sp to rem by dividing by 16. Never scale the entire screenshot to fit 390×844 vertically. `11_theme_light_real` shows **teal**, so use it for structure and verify Bejonb light colors against the code. No independent Redmi DaySheet, Review session, cap control, backlog or burnup close-up was available. Their rows below cite source and the nearest parent shot. Still images cannot establish animation timing.
- Preserve the [design spec](../specs/2026-12-23-bejonb-web-design.md) sections 3–6, [platform decisions](../../decisions/0001-platform.md), W01–W27 and all 449 baseline unit cases. Use the existing actions, persisted values, projections and timer anchors. The preset picker and new shortcuts below are presentation work over those actions, with no change to default behavior. No new storage keys, engine rewrites, change to backup v3 or v1/v2 reads, network assets, telemetry, credentials or runtime packages. Keep RTL, friendly «تو», «وظیفه» and «گروه», Persian digits, isolated mixed text and designed ASCII Gregorian fragments. Keep .ics, foreground-only reminders, local demo separation, zero-key/BYOK safeguards and share fallbacks. No cloud, wallpaper colors, OS alarms or widgets. Android and promo stay read-only. Leave `D CLAUDE.md` and `M apps/android/app/src/main/res/values/strings.xml` alone.
- The owner requests Android Settings geometry. The seven Web categories and controls remain authoritative per spec 4.1. Use Android’s expanded visual groups in that order. Keep disclosure controls for navigation. The extra Plan month mode and Calendar day sheet remain. Where Compose has no identical widget, the tasks explicitly describe the adaptation. Verify outcomes against real app state. Never add decorative buttons with no action.

## Live comparison ledger

**Method.** Installed Playwright WebKit 2413, iPhone 15 profile overridden to exactly 390×844 CSS px, DPR 1 for captures, Asia/Tehran, separate light and dark system schemes, Bejonb, OLED off. First visit 25 Dec 2026. For populated views I used disposable origin storage via the same `bejonb/kv/state` fixture technique as `tests/e2e/fixtures/plan-snapshot.ts:4–22`. Fixed the page clock at 24 Dec 09:30 +03:30. One زیست group, three 08:00 tasks of 30 minutes at P1/P2/P3, third done, yesterday’s P4 overdue, 30 logged minutes and one due Review card, Review enabled. The installed app and other profiles were untouched. Reproduce in both schemes using these steps. Each VP entry supplies the corresponding source locations, exact target and test.

| ID and direct live entry | Observation in both schemes | Android visual anchor and delta |
|---|---|---|
| L1 [Today](https://exp-codex-monorepo.bejonb.pages.dev/today), empty then populated, scroll down | Brand and sun-like Settings square occupy their own row above «امروز», date, free focus and a second plus. Boxed week, standalone management controls and outlined empty panel. Rich hero squeezes the duration across lines between the right-hand 33% circle and action buttons. Legs exist, but the next task lacks group/time and the two actions look alike. Tiny P1/P2 text, open ring, pencil and ellipsis on near-background rows. | R `02_today_empty`, `p1_today_rich`. Date/action row, translucent ambient color, compact strip, centered empty emblem, large minutes, wavy line, shaped badge, clearly emphasized Play, joined rows with bent priority rails. See VP04, VP07–09. |
| L2 All routes, dock, tap + swipe | Four small outlined icons with four captions, rose selection, translucent dock overlapping text, flat independent plus on the right. Mid-swipe the incoming half is plain page background. | R `p1_today_rich`, `p3_calendar_rich`, `p5_plan_kanban_rich`, `p6_analytics_rich`. One inline label in a primary pill, solid high surface and lifted plus. A:271–299,343–390. See VP03–05. |
| L3 Today → Settings → appearance | Seven disconnected text-only cards, X at left, no badges or header art. Expanded theme choices show radio dots in separate tiles. Light mode makes the empty space and ungrouped rows especially clear. | R `09_settings_real`, `11_theme_light_real`. RTL back, two-line hero, gradient Tune emblem, shared section silhouettes, integrated switch rows and checked swatches. VP06. |
| L4 Today → FAB | Large gray-washed backdrop in dark mode, bottom panel with outlined title and group, flat text actions, large notes field, muted rectangular Save. | R `03_editor_real`. Compact editor hugs the bottom, inline title/description, icon chips and a circular arrow below the rule. VP10–11. |
| L5 [Calendar](https://exp-codex-monorepo.bejonb.pages.dev/calendar) → شمسی, میلادی, قمری, day 24 Dec, Gregorian 4 Jun 2026 | Header has one month, system buttons and four large occasion filters above a field of separate monochrome tiles. December wraps on the narrow heading. Circle/square markers already distinguish data. Day sheet shows three dates, task rows and .ics. June 4 has the combined official holiday banner plus two plain entries. | R `p3_calendar_rich`, `05_calendar_real`. Full date and paired calendars above a continuous month surface, corner numbers and restrained marks. F calendar/CalendarScreen.kt:222–427 renders details inline. Transfer that hierarchy into the sheet. VP12–13. |
| L6 [Plan](https://exp-codex-monorepo.bejonb.pages.dev/plan) → all four modes, disclosure, recovery | Three labelled selects, a full-width date and two more controls precede tasks. Month repeats list headers. Board stacks similar flat blocks. Capacity is text. Expanded burnup is a table with tiny meters. One overdue item leaves a tall empty area before the recovery actions. | R `p4_plan_rich`, `p5_plan_kanban_rich`, `06_plan_real`, `06_plan_kanban_real`. Count summary, icon mode pills, triage tiles, dense date dividers, segmented inbox, outlined lanes. F plan/BurnupChart.kt:37–125 draws cumulative curves as connected line segments. VP14–17. |
| L7 Plan → Review → start → reveal → خوب | A small question block gains a divider and answer in place. Four equally styled grade buttons in a 2×2 grid, then the reviewed count. The toolbar dominates the session. | F errors/ErrorsScreen.kt:439–526 flips individual cards. F errors/ErrorReviewSession.kt:96–179 reveals the answer and slides between questions. Distinguish those motions. VP18. |
| L8 Today → next task → start → minimize → reopen → break | Mode pills, bullet list and sound pills. Large blank gaps around a full outlined ring at ۲۵:۰۰. At 09:55:01 the short-break label, skip action and ۰۵:۰۰ appear, but the same full primary circle and plain backdrop remain. Mini bar shows phase, time and a text button. | R `04_pomo_sheet`, `04_focus_full_real`, `05_calendar_real`. Segmented rhythm, elapsed arc, expressive center, round markers, end time, differentiated controls and compact mini transport. `04_focus_timer_real` is a permission prompt. VP19–21. |
| L9 [Analytics](https://exp-codex-monorepo.bejonb.pages.dev/analytics) → scroll, Today → داستان روز | Week navigation, seven horizontal tracks, tall seven-column heatmap with text thresholds. Story opens full-screen with a pale inset portrait, right-aligned minutes, a thin bar, large unused lower area, radio options and one share/save action. | R `07_analytics_real`, `p6_analytics_rich`, `p7_poster_rich`. Overall hero, paired metrics, upright rhythm bars, eight compact week columns, poster sheet with clover, ring, three tiles and subject bars. VP22–23. |

### Motion sampled on the live page

On dark WebKit I sampled document animations on each animation frame during the interactions, continuing 1.1 s after each action. The launcher reported a **471 ms panel transform** and **120 ms scrim opacity**. These were also present on dismissal into Focus. The timed ring and break change each reported only a **900 ms strokeDashoffset** transition. Minimization showed no additional bounds animation. Review reveal and grade returned no active animations in the sampled frames. This agrees with W `lib/ui/Sheet.svelte:87–108`, `routes/focus/FocusRing.svelte:41–53` and `routes/plan/ReviewSession.svelte:61–92`. The time jumps exercised state changes. They did not measure long-running battery cost.

### Why the swipe stutters

I dispatched touch input in mobile Chrome at 390×844 in light and dark, starting at (52,420) and moving right 286 px in 20 steps, then reversing direction on return attempts. The first swipe in each run bounced to Today. A mid-drag capture showed the outgoing page displaced and no Calendar content. A frame sample showed a 358 px pager with only Today populated, then only the loading text, then Today. Repeated attempts could oscillate even with Calendar cached.

I independently issued one native smooth `scrollTo` to `-pager.clientWidth` from fresh Today in each live WebKit profile, recording `history.pushState` arguments and the pager geometry immediately before forwarding each call. The two samples below are separate runs, rounded milliseconds from scroll request. Both ended on Today at offset zero after 1.4 s.

| Run | First push (ms, x, height) | Next push (ms, x, height) |
|---|---|---|
| 1 | /calendar (83, −244, 524) | /today (99, 0, 58) |
| 2 | /calendar (88, −251, 524) | /today (104, 0, 58) |

W `App.svelte:155–161,184–216,226–238,270–289,420–433` has mandatory native RTL snap, a 0.6 intersection threshold, a target lock cleared on input, and only the active panel mounted. `fromPager` suppresses programmatic scrolling during the callback. It does **not** prevent the next observer delivery. `lib/state/navigation.svelte.ts:27–30,67–72,95` pushes history and changes the active tab synchronously. `lib/ui/RouteBoundary.svelte:16–29` can replace a full page with an await message. Mounting, switching inertness, changing flex height and possible re-snapping coincide while momentum is still live. The reverse push is observed. The browser’s exact internal re-snap trigger is inferred. Native scrolling can already be composited. There is no evidence that GPU promotion alone would fix this. Physical iPhone frame rate remains unmeasured.

WebKit dock taps reached −358, −716, −1074 and 0 in sequence in both palettes. Preserve that path, the back-to-Today contract and the existing instant three-page scroll test.

## Execution contract

Work from `apps/web/`. Edit paths below are relative to `src/` unless prefixed with `./`, which denotes the Web root. Brace lists expand literally. Each task also owns its case in `./tests/e2e/visual-parity.spec.ts` (new in VP01), its checkbox here and evidence in `./docs/progress/STATE.md`. Add the failing assertion for the named difference first, run it against the old rendering, then implement that task alone. Commit only after its full check. Keep snapshots/traces under ignored test output. Do not copy promo assets to Git.

**Exact checks.** Define this shell function once in the current terminal. Each task’s `vpcheck` invocation runs type checking, the full baseline suite, production build and budgets, named regression specs, then the same numbered visual case locally and against the live preview. The final live run needs the matching candidate deployed through the existing authorized preview workflow. While the alias still serves the old hash, run the live case as an observation, record the delta and leave candidate acceptance pending. Never report old-preview output as candidate evidence.

```sh
export PATH="$HOME/.local/bin:$PATH"
export PLAYWRIGHT_BROWSERS_PATH=/private/tmp/bejonb-playwright-2413
export TZ=Asia/Tehran
export VP_LIVE=https://exp-codex-monorepo.bejonb.pages.dev
vpcheck() {
  local case_id="$1"
  shift
  pnpm check && pnpm test && pnpm build && pnpm size &&
  pnpm test:e2e --project=webkit-iphone --workers=1 --retries=0 "$@" &&
  VP_BASE=http://127.0.0.1:4173 pnpm test:e2e visual-parity.spec.ts --project=webkit-iphone --workers=1 --retries=0 --grep "$case_id" &&
  VP_BASE="$VP_LIVE" pnpm test:e2e visual-parity.spec.ts --project=webkit-iphone --workers=1 --retries=0 --grep "$case_id"
}
```

Every **Check** below means that command plus visual inspection of the named L state on **live and local WebKit, 390×844, light and dark**. Compare Persian baselines, touch feedback, endpoints and intermediate frames. Also run the affected case at 320 px and 200% text for wrapping, keyboard, scrolling and no inaccessible actions. Preserve focus order and VoiceOver labels, 4.5:1 normal text, 3:1 large text/control boundaries and 48 px control targets. For dense calendar and heatmap grids keep non-overlapping cells and expose a full-size selected-day/detail control. No color-only state. Check reduced motion via OS and the app switch independently. Timing below is a Web mapping where Compose names a spec without milliseconds.

**Budgets.** I ran `TZ=Asia/Tehran pnpm test` (42 suites, 449/449) and `pnpm size` against the matching dist. `.size-limit.json:1–14` measures index + Today, 54.99/55 kB gzip and CSS 6.63/15. `scripts/check-budgets.mjs:13–18,35–48,88–117` reports first transfer 129.66/200 KB, font 67.41/95, each lazy JS ≤20. Plan 16.20, Settings 14.62, editor 11.80, Calendar 7.94, Analytics 6.09, Story 4.16, Focus overlay 2.79, launcher 1.98, mini 0.79. About ten bytes of nominal JS room. Do VP02 before new shell behavior.

The deltas below are **allocation ceilings in gzip kB**, never forecasts or a budget increase. From a 52.3 kB VP02 target the following shell allocations total +2.65 kB, leaving 0.05 kB. `I` means all initial JS, `C` initial CSS, `L` the affected lazy JS. Check actual static imports, preload links and a cold request log alongside the glob. Count the inline sprite in HTML and the cold total. Report boot-time dynamic requests separately, including `App.svelte:176–183` focus recovery. No renaming chunks to evade limits. If short, split at existing interaction boundaries (expanded calendar month, review session, chart detail, optional poster), keep the pre-existing Workbox precache and offline failure UI, and remeasure. If still over, stop that checkpoint with exact byte attribution and alternative cuts. No silent budget revision.

## Ordered work

| Sequence | Deliverable |
|---|---|
| VP01–05 | Reproducible captures, exact icons, stable paging, tokens and dock |
| VP06–11 | Settings, Today, shared rows, sheets and task entry |
| VP12–18 | Calendar, Plan, burnup and Review |
| VP19–23 | Launcher, Focus, mini-player, Analytics and Story |
| VP24 | Candidate comparison and release evidence |


### VP01 · Capture reproducible comparisons

- [x] **Edit** `./tests/e2e/visual-parity.spec.ts` and `./tests/e2e/fixtures/visual-parity.ts` (new). **Refs** A:271–299, R `p1_today_rich` through `p7_poster_rich` as listed above. W `App.svelte:256–303`. `./playwright.config.ts:9–30` currently points to local preview and uses a device preset.
- Ensure each command matches both tagged tests even as the file grows. Name cases `VPnn light` and `VPnn dark`. Explicitly override `baseURL` with `process.env.VP_BASE` when set, viewport, colorScheme, timezone and DPR. Wait for document.fonts.ready. In each scheme set fixture darkMode to system, accentPreset to bejonb and disable OLED/calm before checking resolved attributes. Reuse the seed helper in fresh contexts only. Add L1–L9 checkpoints as cases land. Save response entry hash, scheme, dimensions, screenshots at rest and sampled frame sequence during gestures, URL changes, panel heights, active focus and history writes. Keep animations enabled for motion sampling. Freeze data time separately. Verify production CSS and the matching origin, clear contexts between schemes.
- **Pass** L1 shows the correct 30/90 fixture in each scheme, a separate fresh profile is empty and no user data is imported. Record both before/after raster crops at identical CSS scale. Use ±2 CSS px on specified bounds and baselines, matching token values and zero cropped glyphs. Do not pixel-diff content with different dates or Android status bars.
- **Budget** I/C/L 0. **Check** `vpcheck VP01 smoke.spec.ts offline.spec.ts` · L1 and L2, store the initial red swipe trace separately.

### VP02 · Replace the stroke sprite and recover shell bytes

- [x] **Edit** `lib/ui/Icon.svelte`, `lib/theme/subject-tokens.ts`, `App.svelte`, `./index.html`, `./tests/unit/theme-assets.test.ts`, `./design/upstream/MANIFEST.json`, new `./design/upstream/rounded-paths.txt`, `./public/licenses/compose-rounded.txt` and `./scripts/inject-icons.mjs`. **Refs** A:271–274,365, F common/SubjectTokenColors.kt:29–87, R `09_settings_real` and `p1_today_rich`. Use the exact path register at the end.
- W `lib/ui/Icon.svelte:2–135` joins hand-drawn strokes at 1.8. Settings is a sun, the first two destinations are variations of the same outline, Plan is a list and Analytics is axes. W `lib/theme/subject-tokens.ts:8–12` maps science to sparkles and code to Plan. Replace the eager JS dictionary with a deterministic **single inline SVG sprite** in a marked region before the app mount in index.html. Generate once from the pinned local text, check drift in tests. No runtime injection, duplicated hidden SVGs, icon font, dependency or request. Keep typed keys and accessible `<use>` wrapper. Remove the `App.svelte:256` sprite mount. Preserve all callers. Retain the existing ≥30, symbol/use, no-library test case at `tests/unit/theme-assets.test.ts:50–58`, point its definition check at the new location and strengthen it to verify path bytes, names, unique IDs and resolved references.
- **Pass** 24×24 viewBox, nonzero fill, `currentColor`, stroke none. Keep component paths separate. Rounded glyphs are filled in **both** dock states. Use onSurfaceVariant at rest and onPrimary in the active pill. Mirror only designated AutoMirrored glyphs once. Validate every mapped icon offline in a grid at 16/20/24, no clipped counters or overlapping outlines. Verify science, math and general in the group sheet and rows. No persisted subject key changes.
- **Budget** target I ≤52.3, HTML increase ≤16. Measure before continuing. If insufficient, move only the expanded month content of `routes/today/WeekMonth.svelte` into new `routes/today/ExpandedMonth.svelte`, L ≤4, preserving the measured placeholder and prewarming before drag. No async module evaluation during interaction. **Check** `vpcheck VP02 smoke.spec.ts subjects-goals.spec.ts install.spec.ts offline.spec.ts` · L1–L3, verify actual gear and every tab at rest and active.

### VP03 · Stabilize native paging before styling it

- [x] **Edit** `App.svelte`, `lib/ui/RouteBoundary.svelte`, `routes/{plan/Plan,calendar/Calendar,today/WeekMonth}.svelte`, new `lib/ui/pager.ts`, `./tests/e2e/today.spec.ts` and `./tests/e2e/navigation.spec.ts`. **Refs** A:177–184,295–337 (`beyondViewportPageCount = 4`), R `p3_calendar_rich`, L2 trace above. Keep `lib/state/navigation.svelte.ts` unchanged.
- Keep four keyed, equal-width snap sections. Maintain a mounted set independent of `nav.tab`. Today stays ready. After first paint prewarm adjacent imports one at a time at idle, then the remaining routes. Cache import promises, evict failed entries on retry. Mount ready neighbors while idle, keep already visited pages, and reserve inert route-shaped shells for cold destinations. No inactive autofocus, timers, analytics work or open dialogs. Gate the timer, popstate and Escape hooks in `routes/plan/Plan.svelte:57–74,195–197`, calendar interval in `routes/calendar/Calendar.svelte:29–35` and week scroll listener in `routes/today/WeekMonth.svelte:126–169` by active tab. Refresh once on reactivation. Leave global focus recovery running. Avoid duplicate IDs. On slow/offline chunk failure preserve a labeled retry target. Never show an empty incoming panel.
- Retain native RTL overflow and mandatory snap, vertical document scroll and dock hysteresis. Keep physical positions stable with `align-items:flex-start`, active page in flow and inactive **contents** absolutely positioned within each full-size snap wrapper, clipped to pager bounds. At gesture start lock the wrapper block size once to at least the visible remainder and current content height. Hold until snap settles. Preserve pan-x and pan-y for native paging and vertical scrolling, with explicit child gesture ownership. At long document offsets align the incoming content at its saved y using a single translation measured before the drag, avoiding blank offscreen content. Defer replacing shells, measuring new heights, committing inert and releasing the lock until then. Restore each tab’s document offset at commit using instant scroll and a clamped cached y, without smooth vertical movement. Test long→short pages while deeply scrolled. Avoid scroll anchoring on the moving wrapper. Do not animate height.
- Use one source flag and generation for idle, native drag, dock/programmatic travel and Back. IO only records a candidate. Passive scroll caches x, one rAF updates optional indicator transforms using clamped `−scrollLeft / cachedWidth`. No layout reads per frame, store updates, pushes or import starts. Use `scrollend` where supported, otherwise ≥80 ms scroll silence and two consecutive stable frames within 1 CSS px of a snap point, no finger down. Handle pointercancel from native pan without treating it as settlement. On settled user movement call `pushTab` **once** iff index changed, under the existing echo guard. Programmatic tap, initial route, Back and resize never echo. Cancel stale callbacks on reversal, overlay or width change. Snap instantly for reduced motion. Do not promote every route or translate a second track over native scrolling. Promote only moving indicator layers during interaction.
- **Pass** replay both traces plus 20 forward/reverse sweeps, slow aborted drags, direct Analytics, rapid dock taps, Back after add, nested row/strip/slider gestures, resize and offline. One push per completed user change, zero for abort, exactly one active accessible panel, no blank frames or height collapse, no skipped destination on rapid reversal. 16.67 ms/frame at 60 Hz, 8.33 at 120 when offered. Inspect Web Inspector frames for missed vsync, no gesture task >50 ms. Native touch validation remains M9.4.
- **Budget** I +1.1, C +0.2. **Check** `vpcheck VP03 navigation.spec.ts today.spec.ts offline.spec.ts` then `pnpm test:e2e today.spec.ts -g 'native horizontal' --repeat-each=20 --workers=1 --retries=0` · L2 cold/warm, include the former flake at line 93.

### VP04 · Apply type, surfaces and motion primitives

- [x] **Edit** `app.css`, `lib/motion/{motion-tokens,waapi}.ts`, `lib/ui/Pressable.svelte`, `lib/settings/theme-runtime.svelte.ts`, `./tests/e2e/pressable.spec.ts`. **Refs** D Theme.kt:38–93,479–517,555–592, Typography.kt:11–113, BejonbShapes.kt:15–18, MotionPrimitives.kt:52–104, RollingCounter.kt:18–42, ExpressiveKit.kt:112–117,165–225. R `09_settings_real`, `11_theme_light_real`.
- W `app.css:3–34,52–138,181–188` has the right Estedad subset but a global 1.6 line height, 1.2rem heading and 800/negative tracking brand. Define roles as **size/leading/weight**. Display L/M/S 52/60/700, 42/50/700, 34/42/700. Headline 28/36/700, 24/32/700, 20/28/600. Title 18/26/600, 15/22/500, 13/18/600. Body 15/24/400, 13/20/400, 12/16/400. Label 13/18/600, 11/16/500, 10/14/500. Normal Persian tracking, no synthetic bold. Isolate time LTR with tabular digits, reserve width and roll changed digits ±half a line with 180 ms opacity. Keep text unscaled in morphs.
- W `lib/theme/tokens.generated.css:5–91,324–351` and `apply-theme.ts:3–32` already supply the palette, 4 px rhythm and OLED. Keep generated files intact. Bejonb light/dark background and surface #FBF8F7/#0F121A, low #F3EEF0/#161A25, container #EAE3E6/#1D2230, high #E1D8DC/#272D3F, highest #D8CFD3/#31384D. Primary #243150/#B5C7F2, primaryContainer #DCE3F5/#2B3B61, secondaryContainer #FFDCE2/#692234. Use role variables and their paired inks. Keep W15 error aliases and test contrast. Use background → low grouping → container rows → high raised controls → highest tracks. No blanket outline or shadow. Chip/control/card/hero radii 14/18/24/28, joined outer/inner 24/6, gap 2. Use route padding 16 inline, 12 top plus safe area, 112 bottom plus inset or larger measured occlusion.
- W `lib/motion/motion-tokens.ts:6–34`, `spring.ts:35–65,117–173`, `waapi.ts:7–19`, `lib/ui/Pressable.svelte:23–51`. Reuse stiffness/damping pairs 520/.85 press, 380/.85 settle, 280/.9 reveal, 600/.65 burst. Precompute each easing once, fallback existing cubic. Press .94 on inner visual only, release from current pose, cancel on interruption. Reveal once at +28 px, opacity 0→1, 45 ms × min(index,8) on first entry, never on pager prewarm or re-scroll. Animate transform/opacity only. Crossfade prepainted fills/shapes, cache rects, use `gesture-frame.ts` and temporary will-change. Only contained week/month height and isolated ring dash offset are exceptions.
- **Pass** check `reducedMotion()` on **press** as well as release. Listen for changes, cancel in-flight WAAPI/drag visuals safely and mirror OS reduction under `[data-calm-motion=true]` including pseudo-elements. Snap to final states, opacity only ≤120 ms, no drift, stagger or burst. Test both switches mid-press. Verify all eight presets × two schemes and OLED.
- **Budget** I +0.35, C +1.4. **Check** `vpcheck VP04 pressable.spec.ts polish-contrast.spec.ts settings.spec.ts` · L1/L3 computed type and color, press/cancel/reduce.

### VP05 · Route header, dock and FAB

- [x] **Edit** `App.svelte`, `app.css`, `lib/ui/Dock.svelte`, `routes/{Today,today/TodayHeader,calendar/CalendarHeader,plan/Plan,analytics/Analytics,settings/SettingsOverlay}.svelte`, `./tests/e2e/smoke.spec.ts`. **Refs** A:242–246,271–274,343–390,553–556, D ExpressiveDock.kt:59–154, F today/TodayScreen.kt:1684–1757, R `p1_today_rich`, `p5_plan_kanban_rich`. W `App.svelte:258–270`, `lib/ui/Dock.svelte:16–22,34–68,76–190`.
- Merge redundant stacked headers into one 48-min row per route. Keep one 24 px intact transparent brand and accessible «بجنب» heading in the title cluster for Web identity. Put today's date and return-to-today action at start, Settings gear and Timer at end. Keep the date subline and task creation reachable via the existing FAB. At 390 px put brand and route title in one two-line cluster with the date under Today, yielding the trailing 144 px to three actions. Wrap the title cluster vertically before shrinking tap areas. Keep other route headings, Settings opener and return focus. Expose Android AutoAwesome on Today/Plan via the same lazy AI sheet opener used in `routes/settings/SettingsOverlay.svelte:33–40`, sharing its existing safeguards and focus restoration. Do not initialize a provider on mount.
- Dock high, opaque, 64 high/r32, outlineVariant 1 at .35, horizontal inset 10. Separate circular FAB 58 with 26 Add, primaryContainer, CSS mapping of 6 dp shadow `0 3px 6px rgb(0 0 0 / .20), 0 1px 3px rgb(0 0 0 / .14)`. 12 side margins, 10 gap, 16 above safe bottom. At 390 this leaves 298 for the dock. Default FAB physical right, respect stored side. No blur. Keep 14 px scroll hysteresis. FAB enter scale .8→1 + fade 180 ms, exit reverse 140.
- **Pass** one label only, labelLarge inline with 22 glyph in 24, 6 gap, 46-high primary pill r24, active inline pad 14, rest 11. Keep actual hits ≥48. Measure both layouts once and animate the pill background and icon positions via FLIP, fade the label, spring 520/1. No animated width. At large text move the active label to the heading if it cannot fit, retain four accessible link names. No collision with snackbar, mini bar, keyboard or home indicator.
- **Budget** I +0.45, C +0.75, L +0.2 per touched route. **Check** `vpcheck VP05 smoke.spec.ts navigation.spec.ts ai.spec.ts` · L1/L2 all destinations and both FAB sides.

### VP06 · Settings hierarchy and controls

- [x] **Edit** `App.svelte`, `routes/settings/{SettingsOverlay,ThemeChoice,AccentChoice,OccasionCategories,BackupPanel}.svelte`, new `routes/settings/SettingsRow.svelte`. **Refs** F settings/SettingsScreen.kt:218–438,551–617,694–750,879–1006, D ExpressiveKit.kt:308–425,454–504,534–738. R `09_settings_real`, `10_theme_teal_real`, `11_theme_light_real`. W `App.svelte:392–410,450–461`, `routes/settings/SettingsOverlay.svelte:145–487,507–537`. All seven live panels showed native boxes/radios or unadorned text actions.
- Replace X treatment with RTL AutoMirrored ArrowBack (keep «بستن»). Hero padding 20×10, headlineLarge, bodyMedium subtitle separated by 4, opposite 84 scalloped primary→tertiary Cookie12 badge with 34 onPrimary Tune over a 210 Cookie9 watermark rotated 16° at .08 bleeding 56×34. Entry −42°→0, spring damping .55, Web stiffness 280. On deliberate emblem tap crossfade to the next silhouette from D ExpressiveKit.kt:294–301 and rotate the outer layer +72°, damping .45. Keep the Tune glyph upright. Section label titleSmall primary inset 16, 12 above/8 below. Outer list inset 16, 10 group gaps. Use seven disclosure headers, keep one open at a time with the current collapsed initial state and summaries, expose expanded rows as contiguous high surfaces. Give headers their section badge and ExpandMore/Less. Expanded section rows 24/6 joined corners with 2 gutters. No nested cards.
- Row min 60, padding 16×14 (switch 16×12), badge 40/r13 with 20.8 icon, 14 gap, title 15/24/500 and subtitle 13/20/400 separated by 2. Disabled .38. End gap 12, auto-mirrored chevron for actions only. Web switch mapping 52×32, outline 2 and 16 thumb off, primary track and 24 onPrimary thumb on. Translate center by 20 toward logical end, crossfade fills, retain named role=switch and native keyboard behavior. Theme/FAB/bell single-choice strips with shared 1 px outline, touching inner edges, selected secondaryContainer and Check. Eight swatches wrap at 10×8 gaps with 22 disc, checked 14 mark, selected primary border 1.5, idle outlineVariant .5 at half alpha.
- **Pass** apply the Settings icon matrix below to every header and row, including nested controls. Inspect opening each category, changing theme, palette, sound, FAB and Review, conditional OLED, denied notifications, unavailable install/update and demo. Do not use disabled placeholders for dropped Android features. Ensure both back paths return focus.
- **Budget** I +0.05, C +0.1, L +2.5 Settings. **Check** `vpcheck VP06 settings.spec.ts backup.spec.ts ai.spec.ts onboarding-reminder.spec.ts` · L3 all seven, Bejonb and teal.

### VP07 · Today background, strip and empty states

- [x] **Edit** `routes/Today.svelte`, `routes/today/{TodayHeader,WeekMonth,WeekStrip,TodayEmpty}.svelte`. **Refs** F today/TodayScreen.kt:286–336,345–437,553–601,1759–1847, R `02_today_empty`, `p1_today_rich`. W `routes/today/WeekMonth.svelte:41–49,174–248`, `TodayEmpty.svelte:11–42`.
- Three static radial layers behind the viewport. Center 22%/5%, radius .85 of longer side, primaryContainer (secondaryContainer when floor complete) alpha .44/.16/0 at 0/46/90%. Second 88%/18%, radius .65, secondaryContainer .30/.08/0 at 0/55/100%. Third 55%/0, radius .72 of width, tertiaryContainer .20→0 by 65%. No glow over OLED black. Stack sections 10 + 2 gap. Transparent week, 2 inline margins per date, 6 vertical padding, labelSmall .75, titleSmall, 3 gap, 6 dot. Primary selected capsule, today unselected 1.5 primary border. Keep the handle and inert inactive grid. Interpolate only the isolated viewport height alongside the layer transforms and fades. Retain the current −24/−18 translate layers.
- **Pass** centered 64 badge with 30 EventAvailable or CheckCircle, 24×36 padding and 12/6/16 spacing to heading/body/tonal Add. Verify true empty, all done, filtered empty and zero essentials each retain their W18 action. Never show ۰/۰ without a goal.
- **Budget** I +0.1, C +0.8. **Check** `vpcheck VP07 today.spec.ts w18-today-states.spec.ts` · L1 empty, week drag, month select.

### VP08 · Today hero and next action

- [x] **Edit** `routes/Today.svelte`, `app.css`, `routes/today/GoalCountdown.svelte`. **Refs** F today/TodayScreen.kt:924–1156,1285–1466, R `p1_today_rich`. W `routes/Today.svelte:82–143,153–199`, `app.css:140–147`.
- Render insight pills above hero with existing counts only, 6 gap, 8×3 padding. Hero r28, 18 padding, primaryContainer → secondaryContainer on completed nonempty essentials, tertiaryContainer only for an existing exam state. 184 Cookie9 motif rotated 18°, .08 ink, bleed 36×38 at bottom end. Put headlineLarge minutes above bodyLarge denominator at .68 in a full flexible column. Opposite 60 badge with 56→44 inner shape and 26 progress ring/24 CheckCircle. Move the current 64 percent treatment here. Use the same ratio for the full-width wavy line 12 below, 10 to fact chips. Translate a repeated, fixed SVG wave at 12 px/s inside static progress clip when active. Shield and Story below the numbers. Celebrate false→true once for the same day, 900 ms transform/opacity burst. No replay on load or filter.
- **Pass** UpNext r24 high, padding logical start/end/top/bottom 18/14/16/14. Mask `/brand/walking-steps.webp` (720×188) top center, width minus 24, intrinsic ratio, primary .14. Label, two-line titleLarge, bodyMedium group · time, gaps 2/10. 48 primary Play and quiet cycle, gap 8. Compact group selector with ExpandMore, checked active filter, group/goal management reachable without two empty rows. Changing group, cycle and Shield preserves task ordering, logs and goal labels.
- **Budget** I +0.3, C +0.9. **Check** `vpcheck VP08 focus.spec.ts subjects-goals.spec.ts w18-today-states.spec.ts` · L1 rich, long duration, cycle, complete and undo.

### VP09 · Shared agenda and swipe rows

- [x] **Edit** `routes/today/{TaskRow,TodayAgenda}.svelte`, `routes/Today.svelte`, `lib/ui/SwipeRow.svelte`. **Refs** F today/TodayScreen.kt:1469–1681, F plan/PlanScreen.kt:1106–1207, R `p1_today_rich`. W `routes/today/TaskRow.svelte:54–133`, `lib/ui/SwipeRow.svelte:65–76,193–204`.
- Pass first/last styling per contiguous group. 24/6 joins, 2 gaps, container pending, low done, 8/4 inline and 8 block padding. Start rail in 8 slot with 3.5 stroke, 16-radius bends at exposed ends. P1 error, P2 tertiary, P3 primary, P4 subject accent .45, done .38. Keep textual priority and 13 Flag, 14 Repeat, 16 subject glyph, checked/unchecked 22, titleMedium and bodySmall metadata. Edit via title, 48 Play target only on rows already eligible via the existing Today focus action, keep More and accessible edit label. Distinguish Plan selection from completion.
- **Pass** swipe and hold cancel an in-progress press. Preserve `lib/ui/sheet-model.ts:3–29` 88 action width, .9 gain, .35 velocity, 450 ms hold/8 slop and existing commit logic. Test notes, actual/estimated duration, long RTL/Latin mix, completed section, snooze, delete, undo, selection and pager isolation.
- **Budget** I +0.15, C +0.55. **Check** `vpcheck VP09 w19-task-row-notes.spec.ts backlog-batch.spec.ts today.spec.ts` · L1/L6 long and short rows.

### VP10 · Shared bottom-sheet surface and motion

- [x] **Edit** `lib/ui/{Sheet,UndoSnackbar,GoalEditorSheet,SubjectManagerSheet}.svelte`, `routes/settings/BackupPreviewSheet.svelte`, `routes/ai/AiAssistantSheet.svelte`. **Refs** F common/TaskEditorSheet.kt:219–227, F today/PomodoroLauncherSheet.kt:138–160, D BejonbShapes.kt:15–18, R `03_editor_real`, `04_pomo_sheet`. W `lib/ui/Sheet.svelte:60–108,152–208,267–365` already springs. Scrim uses onBackground at .35, washing dark mode white.
- Use dark neutral scrim at .32 in both themes, low surface with 28 top corners, centered 32×4 handle in 48 hit, 18/26 heading and quiet Close, safe-area footer above keyboard. Map 380/.85 to sheet transform with 260 ms fallback and 180 ms scrim opacity. Keep 0/.5/1 stops, existing dismiss thresholds (see W `lib/ui/sheet-model.ts:9–19`), focus trap, history and nested picker scroll. Size short content to its measured height **at rest**, constrain tall body with independent scrolling. Group selectors use 40 badges, 24/6 joins and primary action. Keep alerts and AI consent visible.
- **Pass** drag, interrupt, rotate, Back, nested dialogs, 200% keyboard and undo return focus without duplicate history. Snackbar clears both dock and mini, no dimmed text underneath a white veil. **Budget** I +0.05, C +0.2, L +0.5 per affected sheet. **Check** `vpcheck VP10 sheet-gesture.spec.ts subjects-goals.spec.ts backup.spec.ts ai.spec.ts` · L4/L5/L8 half and full.

### VP11 · Task entry and pickers

- [x] **Edit** `routes/today/{TaskEditorSheet,DateTimeFields,DurationSlider,JalaliDialog,TimeDial,RecurrenceEditor,ScopeDialog}.svelte`, `lib/ui/PhotoField.svelte`. **Refs** F common/TaskEditorSheet.kt:226–259,463–538,649–771,872–909, D BejonbPickers.kt:98–160, R `03_editor_real`. W `routes/today/TaskEditorSheet.svelte:197–268`.
- Title then compact auto-growing notes, no idle boxes, clear 2 px focus outline. Inset 18×14, gap 10. Horizontally scrollable RTL chips with 6 gap, 15 glyphs CalendarToday/AccessTime/Schedule/Flag/FolderOpen/Repeat/Style. Move group combobox to the group chip. Keep NLP removable suggestions. Active secondaryContainer, inactive outlined, r14. Divider outlineVariant .35 and 48 primary ArrowUpward save retaining «ذخیره». Preserve delete/copy where supported. Match picker titleLarge, r18 controls, selected primary, 48 confirm, typed fallback and visible 1–360 minute output.
- **Pass** verify dirty discard, Enter, typed dates and times, dial drag, recurrence end/scope, mixed numerals and save error. Keyboard never hides the active control. **Budget** I 0, L +1.4 editor. **Check** `vpcheck VP11 quick-add.spec.ts w20-editor-draft.spec.ts w21-recurrence-end.spec.ts repeat-task.spec.ts bidi-preview.spec.ts` · L4 new/edit, keyboard open.

### VP12 · Calendar almanac, month and markers

- [x] **Edit** `routes/calendar/{Calendar,CalendarHeader,MonthGrid,OccasionLegend}.svelte`. **Refs** F calendar/CalendarScreen.kt:88–217,448–470, D JalaliMonthCalendar.kt:143–255,387–525, R `p3_calendar_rich`. W `routes/calendar/Calendar.svelte:87–108`, `CalendarHeader.svelte:35–58`, `MonthGrid.svelte:82–150`.
- Behind the route use primaryContainer at 80%/8%, radius .82 of longer side, .48/.14/0 stops 0/50/100%. TertiaryContainer at 12%/62%, radius .72, .28/.06/0 stops 0/60/100%. Almanac low .74, outlineVariant .45 ×1, 18×16 padding, 12 gap. Selected full date headlineLarge primary over divider and paired secondary dates with vertical rule. Keep system selection as three joined controls. Move filters below grid, keep disclosure and pressed counts. Month card low r24, 1 outlineVariant .4, 14 padding, 10 gap. Give month its own row, titleMedium bold between 34 tonal discs with 20 arrows, Today and export distinct.
- **Pass** Saturday first, 7 equal columns ×54 high, gap 4. Transparent cells r14. Selected primary/onPrimary, otherwise today primaryContainer .72 with 1.25 primary .75 stroke. Friday/holiday error ink, preserve «تعطیل». Main bodyMedium under two 9 px corner digits at .60 where legible. In Jalali use ASCII Gregorian at start, Persian Hijri at end. Rotate secondary systems for other views. Keep accessible full dates. 6 px marker lane, 4 round occasion and 5 square task with 3 gap, contrasting selected ink. Grow rows or move secondary text to almanac at zoom. Month direction ±¼ width, enter 220/fade 180, exit 200/fade 140. Preserve roving focus, arrow direction, date and keyboard activation.
- **Budget** I 0, L +1.4 Calendar. **Check** `vpcheck VP12 calendar.spec.ts w12-calendar-a11y.spec.ts` · L5 all systems, six-row month, selected holiday.

### VP13 · Day details and export

- [x] **Edit** `routes/calendar/{DaySheet,CalendarSyncSheet}.svelte`. **Refs** F calendar/CalendarScreen.kt:222–319,361–427, F settings/CalendarSyncSheet.kt, R `05_calendar_real` for underlying month only. W `routes/calendar/DaySheet.svelte:34–105`.
- Use VP10 panel. Three dates and holiday banner first, 13/18 primary sections. Occasion timeline 12 rail, 10 dot, 2 connector, 14 gap, titleSmall, 7×2 category badge in category ink at .14 background and bodySmall subtext. Holiday title uses error. Task stack low 18/6, 12×8 padding, 20 state glyph, Add and Download in heading. Keep explicit delete, labeled completion and calendar export scope note.
- **Pass** 4 Jun 2026 shows both holidays with categories on. Hiding categories keeps official holiday status. 24 Dec shows the three tasks and returns focus to the selected cell. Undo survives closing. .ics remains one file per request. **Budget** I 0, L +0.45 Calendar. **Check** `vpcheck VP13 calendar.spec.ts ics-export.spec.ts w11-day-sheet-undo.spec.ts` · L5 both sheets and Back.

### VP14 · Plan toolbar and triage

- [x] **Edit** `routes/plan/{Plan,PlanToolbar}.svelte` and `./tests/e2e/{plan,backlog-batch,review,review-photo,w24-board-inbox}.spec.ts`. **Refs** F plan/PlanScreen.kt:175–300,341–400,470–525,960–1014,1285–1326, R `p4_plan_rich`, `06_plan_real`. W `routes/plan/PlanToolbar.svelte:13–48`, `Plan.svelte:52–55,210–242`.
- First change the eager ReviewMode import at W `routes/plan/Plan.svelte:23` to a lazy import at the existing conditional render boundary with a stable placeholder, targeted retry and offline precache. Then replace mode/frame select stacks with labelled radio groups using the same setters. Horizontal scrolling RTL mode row, 8 gap, ≥2 full choices visible, 16 glyph, 6 gap, 10 vertical pad, selected primaryContainer, rest container. Order List/Month/Board/Review per Web, preserve Review gate. Keep date action. Add counts from query and actual goal data, equal triage tiles min 72, r18, padding 12×10, 16 Inbox/WarningAmber/Flag. Low default, primaryContainer .75 for inbox emphasis, errorContainer .72 for alert. Distinguish all-groups recovery from filtered counts.
- **Pass** 6 gap frame and subject chip rows, secondaryContainer active with checked state, quiet outlined inactive. Keep native group selector for overflow, visible filter reset. No fabricated zero metrics. Empty state 64 EventAvailable circle and actionable Add. Update selector-specific tests to check the same options, persistence, arrow keys and Tab between groups. Do not retain duplicate hidden controls for tests.
- **Budget** I 0, L Plan ≤15 after split, Review ≤10. **Check** `vpcheck VP14 plan.spec.ts review.spec.ts w24-board-inbox.spec.ts backlog-batch.spec.ts` · L6 all modes × four ranges and narrow screen.

### VP15 · Plan day, month and capacity

- [x] **Edit** `routes/plan/{PlanList,PlanDayHeader,PlanCalendar,Plan}.svelte`. **Refs** F plan/PlanScreen.kt:679–735,1106–1207, D JalaliMonthCalendar.kt:232–291, R `p4_plan_rich`. W `routes/plan/PlanCalendar.svelte:1–9` delegates to list, `PlanDayHeader.svelte:13–26` has text only, `Plan.svelte:255–270` has functioning cap controls.
- Grouped day heading with 12 top, date and whole-day counts, 20 Add, divider 6 below, today primary .5. Plan rows 20/6 with 2 gaps, selected primaryContainer .65 and 1.5 primary stroke, overdue errorContainer .25. For the Web month add VP12 grid styling above the existing grouped days using `query.groups`. Selecting a cell scrolls/focuses its existing heading. No second date store or repeated row actions.
- **Pass** Web adaptation for cap uses 6-high pill track highest, primary planned fill from start clamped planned/cap, secondary completed overlay limited to planned, textual overage and error edge above cap. Zero cap uses empty track and explicit amount. Show whole-day snapshot even under group filter. Animate scaleX with RTL origin over 180 ms. Preserve numeric entry, slider, reset, undo and all 30 fixture days.
- **Budget** I 0, L +1.15 Plan. **Check** `vpcheck VP15 plan.spec.ts w10-local-dates.spec.ts` · L6 list/month, zero/over cap, filtered, reset.

### VP16 · Board, backlog and batch

- [x] **Edit** `routes/plan/{PlanBoard,BacklogSheet,BatchBar,Plan}.svelte`. **Refs** F plan/PlanScreen.kt:526–593,795–863,1017–1104,1210–1283, F today/BacklogRecoverySheet.kt:93–176,209–328, R `p5_plan_kanban_rich` and `06_plan_kanban_real`. W `routes/plan/PlanBoard.svelte:17–60`, `BacklogSheet.svelte:51–85`.
- Distinct undated Inbox first with 18 glyph and count, joined 20/6 rows. Three ordered status regions with 1 outlineVariant, r24, 12 padding, 6 gaps, titleSmall primary and counts. Keep one-off advance/return and visible empty lanes. Animate moved card via inert visual proxy between cached bounds, settle 380/.85, fade 180. No duplicate interactive records. Batch pill above dock inset 16, 12×6 padding, 48 controls. Keep long press and accessible fallback.
- **Pass** recovery sheet hugs short list, max 420 scrolling group, 18/6 rows, outlineVariant .22, padding 12×10, 16 Schedule and checked states. Preserve W25 all-groups label, movable/unmovable split, selection totals, disabled states and scoped undo. **Budget** I 0, L +0.7 Plan. **Check** `vpcheck VP16 backlog-batch.spec.ts w24-board-inbox.spec.ts plan.spec.ts` · L6 empty/filled lanes, one and many suggestions.

### VP17 · Burnup graphic

- [x] **Edit** `routes/plan/Burnup.svelte` and `./tests/e2e/plan.spec.ts`. **Refs** F plan/BurnupChart.kt:40–125, R `p4_plan_rich` for page styling. W `routes/plan/Burnup.svelte:11–56`.
- Keep immediate W27 summary and expandable sticky table. Insert a responsive 150-high SVG 14 below summary, r28 container with 18 padding. Plot existing points in chronological left-to-right order, x = i/(n−1), y = 1−value/max(1,both series). Connected round-capped segments, no smoothing. Android Canvas values are physical pixels. Use 1.5 outlineVariant planned, 2.25 primary done, primary .25→0 area, 1 vertical primary .35 guide with 4 dot (approximation from 4/6/2/10 Redmi pixels). Animate graphic opacity 180 once.
- **Pass** tap nearest point or step arrows for local date and both totals, no drag capture competing with pager. Zero/single point safe, 121-point fixture bounded, table remains keyboard-readable. **Budget** I 0, L +1.2 Plan. **Check** `vpcheck VP17 plan.spec.ts` · L6 expand, select first/middle/last at 100/200%.

### VP18 · Review flip, reveal and grading

- [x] **Edit** `routes/plan/{ReviewMode,ReviewSession,ReviewCardEditor,ReviewCountBadge}.svelte`, `lib/ui/ReviewPhoto.svelte`. **Refs** F errors/ErrorsScreen.kt:172–262,439–526, ErrorReviewSession.kt:96–179, R `p5_plan_kanban_rich` for parent spacing only. W `routes/plan/ReviewMode.svelte:64–125`, `ReviewSession.svelte:58–98`.
- Low joined list, 18 Style, 16 Add, numeric due chip, Schedule metadata and AddAPhoto in editor. Never expose answers on the list. Use Android’s individual flip on the explicit session reveal button as a Web adaptation. Stable 28-radius container, 20 padding, headlineSmall question, bodyLarge answer, photo contained up to 240. Rotate inner faces Y 0→180, back counter-rotated 180, perspective 960 px, hidden backfaces, 380/.85. At 90° switch accessibility exposure. Only render answer on reveal. No mirrored Persian, duplicate focus or disclosure before activation.
- **Pass** polite count, thin progress via scaleX, session chrome replaces excess toolbar. Four 48 grade controls gap 8, outlined Again, tonal Hard/Easy, filled Good, retain existing labels and interval hints. Wrap to two columns at zoom. On accepted grade only, slide old +⅓ and new −⅓→0 plus fade, keyed by id. Rapid double press persists once. Preserve frozen queue, photo missing/zoom, rollback and focus after grading. Calm instant reveal.
- **Budget** I 0, L +1.6 Review. **Check** `vpcheck VP18 review.spec.ts review-photo.spec.ts` · L7 reveal, all four grades, reload.

### VP19 · Pomodoro launcher

- [x] **Edit** `routes/focus/PomodoroLauncher.svelte` and `./tests/e2e/focus.spec.ts`. **Refs** F today/PomodoroLauncherSheet.kt:75–135,145–258,270–339,376–459,470–529, R `04_pomo_sheet`. W `routes/focus/PomodoroLauncher.svelte:9–86` fixes classic values. `lib/state/focus-view.svelte.ts:133–184` already accepts a target and FocusConfig.
- Inset 20 sides/28 bottom, 16 rhythm, 28 Timer with titleLarge and bodySmall. Keep single and Pomodoro modes. Replace bullets with a joined preset tray, 4 padding/gaps, 8×12 tiles. Classic 25/5/15, deep 50/10/20, quick 15/3/10, four rounds. Tint selection primaryContainer, stroke primary .5 and fade selection 200. Tune opens 2×2 steppers, work 10–90 step 5, short 2–20 step 1, long 10–40 step 5, rounds 2–6 step 1. Use transient controls feeding existing start(config, minutes) only. No new defaults or persistence. Present current free/task target as a chip, with eligible alternatives using existing openFor/openFree and occurrence identity.
- **Pass** structure panel 14×12, 8-high round segments with 6 gap, primary work weight 1, secondaryContainer short .38 and final .70. Labels match selected config. Keep ambient choice, notification explanation and logging note. Full 52 primary Play with 20 glyph. Verify default classic and single still start the exact task, changed values reach the existing config, cancel writes no log.
- **Budget** I 0, L +2.3 launcher. **Check** `vpcheck VP19 focus.spec.ts focus-media.spec.ts` · L8 free, attached, three presets, single and denied permissions.

### VP20 · Focus ring, phase and controls

- [x] **Edit** `routes/focus/{FocusOverlay,FocusRing,FocusCompleteDialog}.svelte`, new `routes/focus/FocusAura.svelte`. **Refs** F today/FocusTimerScreen.kt:148–188,261–264,300–445,447–557, D MorphBlob.kt:45–75, RollingCounter.kt:18–42, R `04_focus_full_real`. W `routes/focus/FocusRing.svelte:10–53` uses remaining fraction and .9 s transition, `FocusOverlay.svelte:43–54,68–139` provides the real state.
- Center title and subject, phase chip 14×6, round markers 7 high, 16 inactive/28 current, 6 gaps. Reserve final widths, transform only the highlights. 26 to ring (40 single), ring square min(78% of inner width,340), 24 horizontal and 32 vertical insets. At 390 expect ~267 px. 12 round stroke, highest track. Draw **elapsed** from 12 o’clock clockwise, clamp 1 − remainingMs/totalMs, zero guard. Fixed wavy SVG with about one wave/38 px circumference, a 1 s linear dash-offset reveal resynced to each real second and an independently rotating wave texture under a stationary progress mask, 16 px/s equivalent. Keep the end anchored, no full-track spinning. Use pathLength normalization. No per-frame path generation. Freeze pause, snap extensions/recovery, reset phase without unwinding. Calm uses a static arc updated once per second.
- 84% Cookie12/SoftBurst silhouettes, crossfade static paths, active rotation 18° plus 8°/s, behind counter. Gradient accentContainer .55 to tertiaryContainer .45 in work, secondaryContainer .55 to primaryContainer .45 on break. Top wash accentContainer .45 to surface. Crossfade prepainted work primary and break secondary layers over 420 ms. Pause/hidden/minimized stops loops. 52/60 bold timer with half-line roll, end-time pill high .78 inset 10×4, 6 gap. Only announce phase transitions and pause, avoid live second spam.
- **Pass** 44 gap then controls 10 apart. Pause 72/r22 → Play circle r36 via two faces, glyph 36. 48 Check for permitted finish, 48 errorContainer .85 Close with confirmation. Keep +1/+5 and Skip conditions, no early finish bypass. 16 ambient icons with existing media actions, no second player or duplicate notification. Test 25:00→12:30→short break→next round→long break, complete, restore, add, pause, clock jump. Exact logs before and after.
- **Budget** I 0, L +3.5 overlay. **Check** `vpcheck VP20 focus.spec.ts focus-media.spec.ts` · L8 sample 0/210/420 ms in both directions plus pause and calm.

### VP21 · Mini-player and shared transition

- [x] **Edit** `App.svelte`, `routes/focus/{FocusOverlay,FocusMiniBar}.svelte`, new `routes/focus/focus-transition.ts`. **Refs** F today/FocusTimerScreen.kt:189–256, D ExpressiveKit.kt:926–1070, A:553–556, R `05_calendar_real` and `06_plan_kanban_real`. W `routes/focus/FocusMiniBar.svelte:19–51` and `App.svelte:292–305,373–382`.
- Add a 56×22 handle drawing inside a 48 touch band. Drag down .85 gain, clamp 0–228.8, p = min(1,offset/104), scale 1−.08p, opacity 1−.16p. Commit via minimize at 104 px or >.70 px/ms downward. Otherwise spring back. Respect inner scroll, pointercancel and button taps. Capture source and destination once each. FLIP a noninteractive shell with 36 radius and crossfade content 180, bounds spring 380/.86. Use the same key on restore, clean up on Back/interruption. Reserve destination even while loading. Immediate transition if reduced.
- **Pass** high stadium with 1 outlineVariant .35 and static shadow `0 2px 6px rgb(0 0 0 / .18)`. Break secondaryContainer .42 with secondary .45 rule. 6 gaps, 6×5 padding, Close 16, phase pill, title max 92 or 124 without phase, tabular time, add-minute action, 36 ring with 2.5 stroke and 16 transport icon. Reuse confirmation for cancellation. At zoom wrap instead of truncating time. Keep at least 8 above dock and reserve measured stacked height plus inset for scrolling/snackbar. Persist across all tabs with exactly one timer and no extra Back entries.
- **Budget** I +0.05, L +1.4 mini/transition. **Check** `vpcheck VP21 focus.spec.ts navigation.spec.ts focus-media.spec.ts` · L8 interrupted drag, all tabs, restore and pause.

### VP22 · Analytics composition and charts

- [x] **Edit** `routes/analytics/{Analytics,FocusRhythm,ActivityHeatmap,WeeklyReflection,SubjectProgressList,MockResults,MockResultEditor}.svelte`. **Refs** F analytics/AnalyticsScreen.kt:105–179,191–289,329–419,480–725, R `p6_analytics_rich`, `07_analytics_real`. W `routes/analytics/Analytics.svelte:21–54`, `FocusRhythm.svelte:9–35`, `ActivityHeatmap.svelte:12–48`.
- Add compact Story action with 16 AutoStories. PrimaryContainer r28 hero, 18 padding, 152 Clover8 at 14°/.09, 64 elapsed-style ring and titleMedium + titleLarge count, gap 16. Use completedCount/totalCount from existing subjectProgress rows. Preserve distinct planned/completed task minutes and logged focus. Keep week controls, reflection, two stats in outlined r24 frame, 16×14 padding. No false rates for empty denominators. Join subject rows 24/6, pad 16.
- Rhythm high r28, 18 padding, 14 gap, seven equal columns over 108 high, gap 6. 20 rounded bars, nonzero min 8% of plot, today primary, others .45, zero dash 16×3 outlineVariant .55. Numeric label above, weekday below. Grow via scaleY from bottom 260 ms, one time. Show existing peak/best values only when present. Heatmap low surface, 16 padding, **8 week columns × 7 weekdays** with 6 column and 4 row gaps. Visual cells 18 high r5 in separate hit slots, future/zero highest .28/.72 then primary .25/.48/.74/1. Add 10×10 r3 legend, keep score thresholds, date details and focusable controls.
- **Pass** correct day identity after transpose, no future activity, accessible numeric labels for every bar, keyboard day details and no-data action. **Budget** I 0, L +2.5 Analytics. **Check** `vpcheck VP22 analytics.spec.ts w10-local-dates.spec.ts` · L9 no data, one active day, full weeks, week shift and mock edit.

### VP23 · Study Story sheet and export

- [x] **Edit** `App.svelte`, `routes/today/StudyStoryOverlay.svelte`, `lib/story/story-render.ts`, `./tests/unit/story.test.ts` and `./tests/e2e/story.spec.ts`. **Refs** D StudyStorySheet.kt:75–245,285–619 at pinned revision, StudyStoryGenerator.kt:61–66,95–96,171–233,278–491, R `p7_poster_rich`, `08_poster_real`. W `routes/today/StudyStoryOverlay.svelte:20–81,82–114`, `story-render.ts:103–213`.
- Present as a bottom sheet with a **single** overlay history owner. 20 sides, 28 bottom, 14 gaps, AutoAwesome badge, 3 joined style choices with 4 gaps and 4 padding. Separate 48 Download and Share with 18 glyphs, 10 gap. Reuse existing PNG/share fallback and abort handling. From Analytics pass today, from Today keep selected date. Style change crossfades rendered preview only after font and canvas readiness.
- One 1080×1440 canvas for preview and export. Frame inset 52, content pad 108, date at y104 size 62, intact logo opposite. With/without top subjects respectively use center (540,558/630), clover outer/inner radii 338/272 or 372/300 rotated 12°, ring radius 224/252, stroke 38/42. Start −90°, clamp existing day fraction. Center measured duration within 1.65r, 68 or 56 for >10 characters, shrink further or wrap safely. Keep measure label and percentage. Three RTL stats at y852/1018, height 178/224, gap 10, radii 42/14. Subject labels from y1126 stride 78 with 14-high right-origin bars. Use the three pinned style palettes and actual Web data.
- **Pass** long Persian duration, no subjects, zero plan, mixed group names and three styles fit without overflow. Preserve accessible description, fallback download and canvas error UI. **Budget** I +0.05, L +3 Story. **Check** `vpcheck VP23 story.spec.ts analytics.spec.ts` · L9 both entry paths, inspect exported PNG and preview.

### VP24 · Candidate parity and release gate

- [ ] **Edit** `./tests/e2e/visual-parity.spec.ts`, `./docs/qa/M9.md` and state evidence only. **Refs** A:295–390, D MotionPrimitives.kt:52–104, all R anchors in L1–L9.
- **Pass** fresh authorized preview hash matches built candidate. Review every pair and motion recording independently at 390×844, light/dark, RTL, reduce and 200%. Compare actual role colors, icon silhouettes and ±2 px component bounds. Log each exception with its platform cause. Verify first launch online, offline reload and lazy tabs, restore/export v3, interrupted focus, storage errors, update and keyboard. Run Safari Web Inspector with cold and warm swipe traces, no blank panels, extra pushes or missed frames. Lighthouse mobile slow-4G LCP ≤1.5 s, CLS ≤.02, INP ≤100 ms in measured interactions. Run the existing axe gate, zero serious/critical. Record any missing external runner as pending. Only after visual acceptance run the single physical iPhone M9.4 checklist, including Wi-Fi LCP ≤1 s, 60/120 Hz where available, safe areas, edge Back and installed offline behavior. Emulation cannot clear hardware gates.
- **Budget** no added runtime. Reconcile all actual JS, CSS, font, lazy, HTML and network totals with the budget section. **Check** `vpcheck VP24 navigation.spec.ts install.spec.ts offline.spec.ts backup.spec.ts && TZ=UTC pnpm test && pnpm test:e2e --workers=1 --retries=0 && VP_BASE="$VP_LIVE" pnpm test:e2e visual-parity.spec.ts --project=webkit-iphone --workers=1 --retries=0` · L1–L9, all 449 original cases retained plus new coverage. No public promotion as part of VP24.

## Icon assignment and exact SVG paths

Source for VP02 is the Compose Material Rounded family used via `apps/android/app/build.gradle.kts:134` and `apps/android/gradle/libs.versions.toml:43`. I read the installed AndroidX 1.7.8 AARs and converted the PathBuilder instructions to SVG commands. SHA-256 for `androidx.compose.material:material-icons-core-android:1.7.8` is `332c06b25e662cc417fb087e76b8faa5cb249f4992ffa3360084a3d4ab882284` and `material-icons-extended-android:1.7.8` is `64e86269f1106848981dd76f0046f81b46f3bd92efb22645de8fd044c0402b61`. Verify in `classes.jar → androidx/compose/material/icons/[automirrored/]rounded/<Name>Kt.class`. These are provenance identifiers only. No Gradle cache dependency in Web.

Use the register below as the pinned input for VP02. For a reproducible extraction from this document run the following from the Web root during that task.

```sh
awk '/^[`]{3}text$/ { block += 1; next } /^[`]{3}$/ && block == 1 { exit } block == 1 { print }' docs/superpowers/plans/2026-12-25-bejonb-web-visual-parity-plan.md > design/upstream/rounded-paths.txt
test "$(wc -l < design/upstream/rounded-paths.txt | tr -d ' ')" = 79
node scripts/inject-icons.mjs
```

Each row is a case-sensitive glyph name, two spaces, then exact `d`. Split literal ` | ` into **separate paths** inside one symbol. Coordinates are physical LTR. For semantic previous week/month use KeyboardArrowLeft and mirror in RTL. Next uses KeyboardArrowRight mirrored. Existing physical chevron-right and chevron-left aliases already point in the named direction and must not be mirrored twice. Mirror ArrowBack, VolumeUp, VolumeOff and MenuBook in RTL. All other glyphs retain these coordinates. Decorative glyphs aria-hidden, focusable=false. Icon-only controls get their own Persian accessible names.

| Web destination or action | Glyphs in order | Compose call sites |
|---|---|---|
| today, calendar, plan, analytics, plus, settings | Today, CalendarMonth, ViewAgenda, Analytics, Add, Settings | A:271–274,365, F today/TodayScreen.kt:1746–1752 |
| clock, timer, play, pause, stop, check, close, edit, trash, bell, flag | AccessTime, Timer, PlayArrow, Pause, Stop, Check, Close, Edit, DeleteOutline, Notifications, Flag | F common/TaskEditorSheet.kt:463–527,667, F today/FocusTimerScreen.kt:459–518. Stop/Edit are compatibility aliases |
| book, science, biotech, math, code, language, psychology, art, general | AutoStories, Science, Biotech, Calculate, Code, Language, Psychology, Draw, Workspaces | F common/SubjectTokenColors.kt:78–87 |
| target, review, image, share, download, sparkles, info, search, more, drag, moon, sun | TrackChanges, Style, Image, Share, Download, AutoAwesome, Info, Search, MoreHoriz, DragIndicator, DarkMode, LightMode | Existing aliases mapped by meaning, F errors/ErrorsScreen.kt:180, D StudyStorySheet.kt:219–242 |
| Today floor, empty, finish, pending, recurrence, recovery, completed toggle | Shield, EventAvailable, CheckCircle, RadioButtonUnchecked, Repeat, Tune, ExpandMore/ExpandLess | F today/TodayScreen.kt:568–575,1153,1617–1674 |
| Editor date, time, length, priority, group, repeat, review, save, copy, delete | CalendarToday, AccessTime, Schedule, Flag, FolderOpen, Repeat, Style, ArrowUpward, ContentCopy, DeleteOutline | F common/TaskEditorSheet.kt:471–527,649–764 |
| Calendar return, previous, next, occasion, task add, export | Today, KeyboardArrowLeft, KeyboardArrowRight, AutoAwesome, Add, Download | D JalaliMonthCalendar.kt:171–224,493–505. Export is Web-specific |
| Plan list, month, board, review, inbox, overdue, goals, batch delete, schedule | ViewAgenda, CalendarMonth, ViewKanban, Style, Inbox, WarningAmber, Flag, Delete, Schedule | F plan/PlanScreen.kt:212–296,350–398,539,627,857. Month is Web-specific |
| Focus adjust, less, more, skip, off, rain, wind, brown/white noise | Tune, Remove, Add, SkipNext, VolumeOff, WaterDrop, Air, GraphicEq | F today/PomodoroLauncherSheet.kt:198,511–529, FocusTimerScreen.kt:461–530 |
| Review reveal, attach, schedule, start, completion. Analytics heatmap, peak, Story | Flip, AddAPhoto, Schedule, PlayArrow, CheckCircle. CalendarViewMonth, LocalFireDepartment, AutoStories | F errors/ErrorsScreen.kt:172–262,439–525, F analytics/AnalyticsScreen.kt:121–130,588,645 |

### Settings matrix

P/S/T mean primary/secondary/tertiary **container** and matching on-container ink. N means highest and onSurfaceVariant. Match F settings/SettingsScreen.kt:245–309,321–370,555–612,669–705,740–743,897–899. For controls specific to the Web categories use the indicated semantic equivalent. A section header gets the first glyph before the dash in the table. Trailing navigation uses AutoMirrored KeyboardArrowRight, disclosure uses ExpandMore/Less, selected segments and dots use Check.

| Section in Web order | Header — visible row mappings |
|---|---|
| امروز و برنامه‌ریزی | Today P — essentials Shield P, FAB SwapHoriz S, Review Repeat P, groups Workspaces T |
| تمرکز و صدا | Timer P — goal TrackChanges P, ambient GraphicEq S, effects VolumeUp T, finish bell NotificationsActive S |
| یادآوری و اعلان‌ها | NotificationsActive S — reminder NotificationsActive S, permission Notifications N, any displayed reminder time AccessTime P |
| تقویم و مناسبت‌ها | CalendarMonth T — national Flag P, religious DarkMode S, world Language T, history History N. Keep checkbox multi-selection |
| ظاهر و حرکت | Palette P — mode BrightnessMedium P, preset Palette P, OLED DarkMode S, reduced motion Animation P |
| داده‌ها و حریم خصوصی | FolderOpen P — backup Download P, restore UploadFile T, assistant AutoAwesome P |
| راهنما و درباره بجنب | Info N — onboarding MenuBook P, demo Science T, install Add S, update SystemUpdate N or P when ready |

<details>
<summary>79 rounded vector definitions · SVG 24×24 · Apache 2.0</summary>

```text
Today  M19 3h-1L18 2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v1L8 3L8 2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v1L5 3c-1.11 0 -1.99 0.9 -1.99 2L3 19c0 1.1 0.89 2 2 2h14c1.1 0 2 -0.9 2 -2L21 5c0 -1.1 -0.9 -2 -2 -2ZM18 19L6 19c-0.55 0 -1 -0.45 -1 -1L5 8h14v10c0 0.55 -0.45 1 -1 1ZM8 10h3c0.55 0 1 0.45 1 1v3c0 0.55 -0.45 1 -1 1L8 15c-0.55 0 -1 -0.45 -1 -1v-3c0 -0.55 0.45 -1 1 -1Z
CalendarMonth  M17 2c-0.55 0 -1 0.45 -1 1v1H8V3c0 -0.55 -0.45 -1 -1 -1S6 2.45 6 3v1H5C3.89 4 3.01 4.9 3.01 6L3 20c0 1.1 0.89 2 2 2h14c1.1 0 2 -0.9 2 -2V6c0 -1.1 -0.9 -2 -2 -2h-1V3C18 2.45 17.55 2 17 2ZM19 20H5V10h14V20ZM11 13c0 -0.55 0.45 -1 1 -1s1 0.45 1 1s-0.45 1 -1 1S11 13.55 11 13ZM7 13c0 -0.55 0.45 -1 1 -1s1 0.45 1 1s-0.45 1 -1 1S7 13.55 7 13ZM15 13c0 -0.55 0.45 -1 1 -1s1 0.45 1 1s-0.45 1 -1 1S15 13.55 15 13ZM11 17c0 -0.55 0.45 -1 1 -1s1 0.45 1 1s-0.45 1 -1 1S11 17.55 11 17ZM7 17c0 -0.55 0.45 -1 1 -1s1 0.45 1 1s-0.45 1 -1 1S7 17.55 7 17ZM15 17c0 -0.55 0.45 -1 1 -1s1 0.45 1 1s-0.45 1 -1 1S15 17.55 15 17Z
ViewAgenda  M19 13H5c-1.1 0 -2 0.9 -2 2v4c0 1.1 0.9 2 2 2h14c1.1 0 2 -0.9 2 -2v-4C21 13.9 20.1 13 19 13Z | M19 3H5C3.9 3 3 3.9 3 5v4c0 1.1 0.9 2 2 2h14c1.1 0 2 -0.9 2 -2V5C21 3.9 20.1 3 19 3Z
Analytics  M19 3H5C3.9 3 3 3.9 3 5v14c0 1.1 0.9 2 2 2h14c1.1 0 2 -0.9 2 -2V5C21 3.9 20.1 3 19 3ZM8 17L8 17c-0.55 0 -1 -0.45 -1 -1v-3c0 -0.55 0.45 -1 1 -1s1 0.45 1 1v3C9 16.55 8.55 17 8 17ZM12 17L12 17c-0.55 0 -1 -0.45 -1 -1v-1c0 -0.55 0.45 -1 1 -1s1 0.45 1 1v1C13 16.55 12.55 17 12 17ZM12 12c-0.55 0 -1 -0.45 -1 -1s0.45 -1 1 -1s1 0.45 1 1S12.55 12 12 12ZM16 17L16 17c-0.55 0 -1 -0.45 -1 -1V8c0 -0.55 0.45 -1 1 -1s1 0.45 1 1v8C17 16.55 16.55 17 16 17Z
Add  M18 13h-5v5c0 0.55 -0.45 1 -1 1s-1 -0.45 -1 -1v-5H6c-0.55 0 -1 -0.45 -1 -1s0.45 -1 1 -1h5V6c0 -0.55 0.45 -1 1 -1s1 0.45 1 1v5h5c0.55 0 1 0.45 1 1s-0.45 1 -1 1Z
Settings  M19.5 12c0 -0.23 -0.01 -0.45 -0.03 -0.68l1.86 -1.41c0.4 -0.3 0.51 -0.86 0.26 -1.3l-1.87 -3.23c-0.25 -0.44 -0.79 -0.62 -1.25 -0.42l-2.15 0.91c-0.37 -0.26 -0.76 -0.49 -1.17 -0.68l-0.29 -2.31C14.8 2.38 14.37 2 13.87 2h-3.73C9.63 2 9.2 2.38 9.14 2.88L8.85 5.19c-0.41 0.19 -0.8 0.42 -1.17 0.68L5.53 4.96c-0.46 -0.2 -1 -0.02 -1.25 0.42L2.41 8.62c-0.25 0.44 -0.14 0.99 0.26 1.3l1.86 1.41C4.51 11.55 4.5 11.77 4.5 12s0.01 0.45 0.03 0.68l-1.86 1.41c-0.4 0.3 -0.51 0.86 -0.26 1.3l1.87 3.23c0.25 0.44 0.79 0.62 1.25 0.42l2.15 -0.91c0.37 0.26 0.76 0.49 1.17 0.68l0.29 2.31C9.2 21.62 9.63 22 10.13 22h3.73c0.5 0 0.93 -0.38 0.99 -0.88l0.29 -2.31c0.41 -0.19 0.8 -0.42 1.17 -0.68l2.15 0.91c0.46 0.2 1 0.02 1.25 -0.42l1.87 -3.23c0.25 -0.44 0.14 -0.99 -0.26 -1.3l-1.86 -1.41C19.49 12.45 19.5 12.23 19.5 12ZM12.04 15.5c-1.93 0 -3.5 -1.57 -3.5 -3.5s1.57 -3.5 3.5 -3.5s3.5 1.57 3.5 3.5S13.97 15.5 12.04 15.5Z
Tune  M3 18c0 0.55 0.45 1 1 1h5v-2L4 17c-0.55 0 -1 0.45 -1 1ZM3 6c0 0.55 0.45 1 1 1h9L13 5L4 5c-0.55 0 -1 0.45 -1 1ZM13 20v-1h7c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1h-7v-1c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v4c0 0.55 0.45 1 1 1s1 -0.45 1 -1ZM7 10v1L4 11c-0.55 0 -1 0.45 -1 1s0.45 1 1 1h3v1c0 0.55 0.45 1 1 1s1 -0.45 1 -1v-4c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1ZM21 12c0 -0.55 -0.45 -1 -1 -1h-9v2h9c0.55 0 1 -0.45 1 -1ZM16 9c0.55 0 1 -0.45 1 -1L17 7h3c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1h-3L17 4c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v4c0 0.55 0.45 1 1 1Z
BrightnessMedium  M20 15.31l1.9 -1.9c0.78 -0.78 0.78 -2.05 0 -2.83L20 8.69L20 6c0 -1.1 -0.9 -2 -2 -2h-2.69l-1.9 -1.9c-0.78 -0.78 -2.05 -0.78 -2.83 0L8.69 4L6 4c-1.1 0 -2 0.9 -2 2v2.69l-1.9 1.9c-0.78 0.78 -0.78 2.05 0 2.83l1.9 1.9L4 18c0 1.1 0.9 2 2 2h2.69l1.9 1.9c0.78 0.78 2.05 0.78 2.83 0l1.9 -1.9L18 20c1.1 0 2 -0.9 2 -2v-2.69ZM12 16.9L12 7.1c0 -0.61 0.55 -1.11 1.15 -0.99C15.91 6.65 18 9.08 18 12s-2.09 5.35 -4.85 5.89c-0.6 0.12 -1.15 -0.38 -1.15 -0.99Z
Palette  M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10c1.38 0 2.5 -1.12 2.5 -2.5c0 -0.61 -0.23 -1.2 -0.64 -1.67c-0.08 -0.1 -0.13 -0.21 -0.13 -0.33c0 -0.28 0.22 -0.5 0.5 -0.5H16c3.31 0 6 -2.69 6 -6C22 6.04 17.51 2 12 2ZM17.5 13c-0.83 0 -1.5 -0.67 -1.5 -1.5c0 -0.83 0.67 -1.5 1.5 -1.5s1.5 0.67 1.5 1.5C19 12.33 18.33 13 17.5 13ZM14.5 9C13.67 9 13 8.33 13 7.5C13 6.67 13.67 6 14.5 6S16 6.67 16 7.5C16 8.33 15.33 9 14.5 9ZM5 11.5C5 10.67 5.67 10 6.5 10S8 10.67 8 11.5C8 12.33 7.33 13 6.5 13S5 12.33 5 11.5ZM11 7.5C11 8.33 10.33 9 9.5 9S8 8.33 8 7.5C8 6.67 8.67 6 9.5 6S11 6.67 11 7.5Z
DarkMode  M11.01 3.05C6.51 3.54 3 7.36 3 12c0 4.97 4.03 9 9 9c4.63 0 8.45 -3.5 8.95 -8c0.09 -0.79 -0.78 -1.42 -1.54 -0.95c-0.84 0.54 -1.84 0.85 -2.91 0.85c-2.98 0 -5.4 -2.42 -5.4 -5.4c0 -1.06 0.31 -2.06 0.84 -2.89C12.39 3.94 11.9 2.98 11.01 3.05Z
Animation  M15 2c-2.71 0 -5.05 1.54 -6.22 3.78c-1.28 0.67 -2.34 1.72 -3 3C3.54 9.95 2 12.29 2 15c0 3.87 3.13 7 7 7c2.71 0 5.05 -1.54 6.22 -3.78c1.28 -0.67 2.34 -1.72 3 -3C20.46 14.05 22 11.71 22 9C22 5.13 18.87 2 15 2ZM9 20c-2.76 0 -5 -2.24 -5 -5c0 -1.12 0.37 -2.16 1 -3c0 3.87 3.13 7 7 7C11.16 19.63 10.12 20 9 20ZM12 17c-2.76 0 -5 -2.24 -5 -5c0 -1.12 0.37 -2.16 1 -3c0 3.86 3.13 6.99 7 7C14.16 16.63 13.12 17 12 17ZM16.7 13.7C16.17 13.89 15.6 14 15 14c-2.76 0 -5 -2.24 -5 -5c0 -0.6 0.11 -1.17 0.3 -1.7C10.83 7.11 11.4 7 12 7c2.76 0 5 2.24 5 5C17 12.6 16.89 13.17 16.7 13.7ZM19 12c0 -3.86 -3.13 -6.99 -7 -7c0.84 -0.63 1.87 -1 3 -1c2.76 0 5 2.24 5 5C20 10.12 19.63 11.16 19 12Z
VolumeUp  M3 10v4c0 0.55 0.45 1 1 1h3l3.29 3.29c0.63 0.63 1.71 0.18 1.71 -0.71L12 6.41c0 -0.89 -1.08 -1.34 -1.71 -0.71L7 9L4 9c-0.55 0 -1 0.45 -1 1ZM16.5 12c0 -1.77 -1.02 -3.29 -2.5 -4.03v8.05c1.48 -0.73 2.5 -2.25 2.5 -4.02ZM14 4.45v0.2c0 0.38 0.25 0.71 0.6 0.85C17.18 6.53 19 9.06 19 12s-1.82 5.47 -4.4 6.5c-0.36 0.14 -0.6 0.47 -0.6 0.85v0.2c0 0.63 0.63 1.07 1.21 0.85C18.6 19.11 21 15.84 21 12s-2.4 -7.11 -5.79 -8.4c-0.58 -0.23 -1.21 0.22 -1.21 0.85Z
NotificationsActive  M18 16v-5c0 -3.07 -1.64 -5.64 -4.5 -6.32L13.5 4c0 -0.83 -0.68 -1.5 -1.51 -1.5S10.5 3.17 10.5 4v0.68C7.63 5.36 6 7.92 6 11v5l-1.3 1.29c-0.63 0.63 -0.19 1.71 0.7 1.71h13.17c0.89 0 1.34 -1.08 0.71 -1.71L18 16ZM11.99 22c1.1 0 2 -0.9 2 -2h-4c0 1.1 0.89 2 2 2ZM6.77 4.73c0.42 -0.38 0.43 -1.03 0.03 -1.43c-0.38 -0.38 -1 -0.39 -1.39 -0.02C3.7 4.84 2.52 6.96 2.14 9.34c-0.09 0.61 0.38 1.16 1 1.16c0.48 0 0.9 -0.35 0.98 -0.83c0.3 -1.94 1.26 -3.67 2.65 -4.94ZM18.6 3.28c-0.4 -0.37 -1.02 -0.36 -1.4 0.02c-0.4 0.4 -0.38 1.04 0.03 1.42c1.38 1.27 2.35 3 2.65 4.94c0.07 0.48 0.49 0.83 0.98 0.83c0.61 0 1.09 -0.55 0.99 -1.16c-0.38 -2.37 -1.55 -4.48 -3.25 -6.05Z
Notifications  M12 22c1.1 0 2 -0.9 2 -2h-4c0 1.1 0.89 2 2 2ZM18 16v-5c0 -3.07 -1.64 -5.64 -4.5 -6.32L13.5 4c0 -0.83 -0.67 -1.5 -1.5 -1.5s-1.5 0.67 -1.5 1.5v0.68C7.63 5.36 6 7.92 6 11v5l-1.29 1.29c-0.63 0.63 -0.19 1.71 0.7 1.71h13.17c0.89 0 1.34 -1.08 0.71 -1.71L18 16Z
AccessTime  M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2ZM12 20c-4.42 0 -8 -3.58 -8 -8s3.58 -8 8 -8s8 3.58 8 8s-3.58 8 -8 8ZM11.78 7h-0.06c-0.4 0 -0.72 0.32 -0.72 0.72v4.72c0 0.35 0.18 0.68 0.49 0.86l4.15 2.49c0.34 0.2 0.78 0.1 0.98 -0.24c0.21 -0.34 0.1 -0.79 -0.25 -0.99l-3.87 -2.3L12.5 7.72c0 -0.4 -0.32 -0.72 -0.72 -0.72Z
Repeat  M7 7h10v1.79c0 0.45 0.54 0.67 0.85 0.35l2.79 -2.79c0.2 -0.2 0.2 -0.51 0 -0.71l-2.79 -2.79c-0.31 -0.31 -0.85 -0.09 -0.85 0.36L17 5L6 5c-0.55 0 -1 0.45 -1 1v4c0 0.55 0.45 1 1 1s1 -0.45 1 -1L7 7ZM17 17L7 17v-1.79c0 -0.45 -0.54 -0.67 -0.85 -0.35l-2.79 2.79c-0.2 0.2 -0.2 0.51 0 0.71l2.79 2.79c0.31 0.31 0.85 0.09 0.85 -0.36L7 19h11c0.55 0 1 -0.45 1 -1v-4c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v3Z
SwapHoriz  M6.14 11.86l-2.78 2.79c-0.19 0.2 -0.19 0.51 0 0.71l2.78 2.79c0.31 0.32 0.85 0.09 0.85 -0.35L6.99 16L13 16c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1L6.99 14v-1.79c0 -0.45 -0.54 -0.67 -0.85 -0.35ZM20.65 8.65l-2.78 -2.79c-0.31 -0.32 -0.85 -0.09 -0.85 0.35L17.02 8L11 8c-0.55 0 -1 0.45 -1 1s0.45 1 1 1h6.01v1.79c0 0.45 0.54 0.67 0.85 0.35l2.78 -2.79c0.2 -0.19 0.2 -0.51 0.01 -0.7Z
AutoAwesome  M19.46 8l0.79 -1.75L22 5.46c0.39 -0.18 0.39 -0.73 0 -0.91l-1.75 -0.79L19.46 2c-0.18 -0.39 -0.73 -0.39 -0.91 0l-0.79 1.75L16 4.54c-0.39 0.18 -0.39 0.73 0 0.91l1.75 0.79L18.54 8C18.72 8.39 19.28 8.39 19.46 8ZM11.5 9.5L9.91 6C9.56 5.22 8.44 5.22 8.09 6L6.5 9.5L3 11.09c-0.78 0.36 -0.78 1.47 0 1.82l3.5 1.59L8.09 18c0.36 0.78 1.47 0.78 1.82 0l1.59 -3.5l3.5 -1.59c0.78 -0.36 0.78 -1.47 0 -1.82L11.5 9.5ZM18.54 16l-0.79 1.75L16 18.54c-0.39 0.18 -0.39 0.73 0 0.91l1.75 0.79L18.54 22c0.18 0.39 0.73 0.39 0.91 0l0.79 -1.75L22 19.46c0.39 -0.18 0.39 -0.73 0 -0.91l-1.75 -0.79L19.46 16C19.28 15.61 18.72 15.61 18.54 16Z
Science  M20.54 17.73L15 11V5h1c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1H8C7.45 3 7 3.45 7 4s0.45 1 1 1h1v6l-5.54 6.73C3.14 18.12 3 18.56 3 19c0.01 1.03 0.82 2 2 2H19c1.19 0 2 -0.97 2 -2C21 18.56 20.86 18.12 20.54 17.73Z
UploadFile  M19.41 7.41l-4.83 -4.83C14.21 2.21 13.7 2 13.17 2H6C4.9 2 4.01 2.9 4.01 4L4 20c0 1.1 0.89 2 1.99 2H18c1.1 0 2 -0.9 2 -2V8.83C20 8.3 19.79 7.79 19.41 7.41ZM14.8 15H13v3c0 0.55 -0.45 1 -1 1s-1 -0.45 -1 -1v-3H9.21c-0.45 0 -0.67 -0.54 -0.35 -0.85l2.8 -2.79c0.2 -0.19 0.51 -0.19 0.71 0l2.79 2.79C15.46 14.46 15.24 15 14.8 15ZM14 9c-0.55 0 -1 -0.45 -1 -1V3.5L18.5 9H14Z
Download  M16.59 9H15V4c0 -0.55 -0.45 -1 -1 -1h-4c-0.55 0 -1 0.45 -1 1v5H7.41c-0.89 0 -1.34 1.08 -0.71 1.71l4.59 4.59c0.39 0.39 1.02 0.39 1.41 0l4.59 -4.59c0.63 -0.63 0.19 -1.71 -0.7 -1.71ZM5 19c0 0.55 0.45 1 1 1h12c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1H6c-0.55 0 -1 0.45 -1 1Z
SystemUpdate  M17 1.01L7 1c-1.1 0 -2 0.9 -2 2v18c0 1.1 0.9 2 2 2h10c1.1 0 2 -0.9 2 -2L19 3c0 -1.1 -0.9 -1.99 -2 -1.99ZM17 19L7 19L7 5h10v14ZM14.79 13L13 13L13 9c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v4L9.21 13c-0.45 0 -0.67 0.54 -0.35 0.85l2.79 2.79c0.2 0.2 0.51 0.2 0.71 0l2.79 -2.79c0.31 -0.31 0.09 -0.85 -0.36 -0.85Z
Info  M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10s10 -4.48 10 -10S17.52 2 12 2ZM12 17c-0.55 0 -1 -0.45 -1 -1v-4c0 -0.55 0.45 -1 1 -1s1 0.45 1 1v4c0 0.55 -0.45 1 -1 1ZM13 9h-2L11 7h2v2Z
Check  M9 16.17L5.53 12.7c-0.39 -0.39 -1.02 -0.39 -1.41 0c-0.39 0.39 -0.39 1.02 0 1.41l4.18 4.18c0.39 0.39 1.02 0.39 1.41 0L20.29 7.71c0.39 -0.39 0.39 -1.02 0 -1.41c-0.39 -0.39 -1.02 -0.39 -1.41 0L9 16.17Z
KeyboardArrowRight  M9.29 15.88L13.17 12L9.29 8.12c-0.39 -0.39 -0.39 -1.02 0 -1.41c0.39 -0.39 1.02 -0.39 1.41 0l4.59 4.59c0.39 0.39 0.39 1.02 0 1.41L10.7 17.3c-0.39 0.39 -1.02 0.39 -1.41 0c-0.38 -0.39 -0.39 -1.03 0 -1.42Z
KeyboardArrowLeft  M14.71 15.88L10.83 12l3.88 -3.88c0.39 -0.39 0.39 -1.02 0 -1.41c-0.39 -0.39 -1.02 -0.39 -1.41 0L8.71 11.3c-0.39 0.39 -0.39 1.02 0 1.41l4.59 4.59c0.39 0.39 1.02 0.39 1.41 0c0.38 -0.39 0.39 -1.03 0 -1.42Z
KeyboardArrowDown  M8.12 9.29L12 13.17l3.88 -3.88c0.39 -0.39 1.02 -0.39 1.41 0c0.39 0.39 0.39 1.02 0 1.41l-4.59 4.59c-0.39 0.39 -1.02 0.39 -1.41 0L6.7 10.7c-0.39 -0.39 -0.39 -1.02 0 -1.41c0.39 -0.38 1.03 -0.39 1.42 0Z
ArrowBack  M19 11H7.83l4.88 -4.88c0.39 -0.39 0.39 -1.03 0 -1.42c-0.39 -0.39 -1.02 -0.39 -1.41 0l-6.59 6.59c-0.39 0.39 -0.39 1.02 0 1.41l6.59 6.59c0.39 0.39 1.02 0.39 1.41 0c0.39 -0.39 0.39 -1.02 0 -1.41L7.83 13H19c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1Z
Shield  M11.3 2.26l-6 2.25C4.52 4.81 4 5.55 4 6.39v4.7c0 4.83 3.13 9.37 7.43 10.75c0.37 0.12 0.77 0.12 1.14 0c4.3 -1.38 7.43 -5.91 7.43 -10.75v-4.7c0 -0.83 -0.52 -1.58 -1.3 -1.87l-6 -2.25C12.25 2.09 11.75 2.09 11.3 2.26Z
Timer  M10 3h4c0.55 0 1 -0.45 1 -1c0 -0.55 -0.45 -1 -1 -1h-4C9.45 1 9 1.45 9 2C9 2.55 9.45 3 10 3Z | M19.03 7.39l0.75 -0.75c0.38 -0.38 0.39 -1.01 0 -1.4c0 0 -0.01 -0.01 -0.01 -0.01c-0.39 -0.39 -1.01 -0.38 -1.4 0l-0.75 0.75C16.07 4.74 14.12 4 12 4c-4.8 0 -8.88 3.96 -9 8.76C2.87 17.84 6.94 22 12 22c4.98 0 9 -4.03 9 -9C21 10.88 20.26 8.93 19.03 7.39ZM13 13c0 0.55 -0.45 1 -1 1s-1 -0.45 -1 -1V9c0 -0.55 0.45 -1 1 -1s1 0.45 1 1V13Z
Flag  M14.4 6l-0.24 -1.2c-0.09 -0.46 -0.5 -0.8 -0.98 -0.8H6c-0.55 0 -1 0.45 -1 1v15c0 0.55 0.45 1 1 1s1 -0.45 1 -1v-6h5.6l0.24 1.2c0.09 0.47 0.5 0.8 0.98 0.8H19c0.55 0 1 -0.45 1 -1V7c0 -0.55 -0.45 -1 -1 -1h-4.6Z
PlayArrow  M8 6.82v10.36c0 0.79 0.87 1.27 1.54 0.84l8.14 -5.18c0.62 -0.39 0.62 -1.29 0 -1.69L9.54 5.98C8.87 5.55 8 6.03 8 6.82Z
AutoStories  M18.15 1.35l-4 4C14.05 5.45 14 5.57 14 5.71v8.17c0 0.43 0.51 0.66 0.83 0.37l4 -3.6c0.11 -0.09 0.17 -0.23 0.17 -0.37V1.71C19 1.26 18.46 1.04 18.15 1.35ZM22.47 5.2C22 4.96 21.51 4.76 21 4.59v12.03C19.86 16.21 18.69 16 17.5 16c-1.9 0 -3.78 0.54 -5.5 1.58V5.48C10.38 4.55 8.51 4 6.5 4C4.71 4 3.02 4.44 1.53 5.2C1.2 5.36 1 5.71 1 6.08v12.08c0 0.76 0.81 1.23 1.48 0.87C3.69 18.4 5.05 18 6.5 18c2.07 0 3.98 0.82 5.5 2c1.52 -1.18 3.43 -2 5.5 -2c1.45 0 2.81 0.4 4.02 1.04C22.19 19.4 23 18.93 23 18.17V6.08C23 5.71 22.8 5.36 22.47 5.2Z
EventAvailable  M16 10.53c-0.29 -0.29 -0.77 -0.29 -1.06 0l-4.35 4.35L9 13.29c-0.29 -0.29 -0.77 -0.29 -1.06 0c-0.29 0.29 -0.29 0.77 0 1.06l1.94 1.94c0.39 0.39 1.02 0.39 1.41 0l4.7 -4.7c0.3 -0.29 0.3 -0.77 0.01 -1.06ZM19 3h-1L18 2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v1L8 3L8 2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v1L5 3c-1.11 0 -1.99 0.9 -1.99 2L3 19c0 1.1 0.89 2 2 2h14c1.1 0 2 -0.9 2 -2L21 5c0 -1.1 -0.9 -2 -2 -2ZM18 19L6 19c-0.55 0 -1 -0.45 -1 -1L5 8h14v10c0 0.55 -0.45 1 -1 1Z
CheckCircle  M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10s10 -4.48 10 -10S17.52 2 12 2ZM9.29 16.29L5.7 12.7c-0.39 -0.39 -0.39 -1.02 0 -1.41c0.39 -0.39 1.02 -0.39 1.41 0L10 14.17l6.88 -6.88c0.39 -0.39 1.02 -0.39 1.41 0c0.39 0.39 0.39 1.02 0 1.41l-7.59 7.59c-0.38 0.39 -1.02 0.39 -1.41 0Z
RadioButtonUnchecked  M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10s10 -4.48 10 -10S17.52 2 12 2ZM12 20c-4.42 0 -8 -3.58 -8 -8s3.58 -8 8 -8s8 3.58 8 8s-3.58 8 -8 8Z
ExpandLess  M11.29 8.71L6.7 13.3c-0.39 0.39 -0.39 1.02 0 1.41c0.39 0.39 1.02 0.39 1.41 0L12 10.83l3.88 3.88c0.39 0.39 1.02 0.39 1.41 0c0.39 -0.39 0.39 -1.02 0 -1.41L12.7 8.71c-0.38 -0.39 -1.02 -0.39 -1.41 0Z
ExpandMore  M15.88 9.29L12 13.17L8.12 9.29c-0.39 -0.39 -1.02 -0.39 -1.41 0c-0.39 0.39 -0.39 1.02 0 1.41l4.59 4.59c0.39 0.39 1.02 0.39 1.41 0l4.59 -4.59c0.39 -0.39 0.39 -1.02 0 -1.41c-0.39 -0.38 -1.03 -0.39 -1.42 0Z
Biotech  M7 19c-1.1 0 -2 0.9 -2 2h14c0 -1.1 -0.9 -2 -2 -2h-4v-2h3c1.1 0 2 -0.9 2 -2h-8c-1.66 0 -3 -1.34 -3 -3c0 -1.09 0.59 -2.04 1.46 -2.56C8.17 9.03 8 8.54 8 8c0 -0.21 0.04 -0.42 0.09 -0.62C6.28 8.13 5 9.92 5 12c0 2.76 2.24 5 5 5v2H7Z | M10.56 5.51C11.91 5.54 13 6.64 13 8c0 0.75 -0.33 1.41 -0.85 1.87l0.25 0.68c0.19 0.52 0.76 0.79 1.28 0.6c0.19 0.52 0.76 0.79 1.28 0.6c0.52 -0.19 0.79 -0.76 0.6 -1.28c0.52 -0.19 0.79 -0.76 0.6 -1.28L14.1 3.54c-0.19 -0.52 -0.76 -0.79 -1.28 -0.6c-0.19 -0.52 -0.76 -0.79 -1.28 -0.6c-0.52 0.19 -0.79 0.76 -0.6 1.28c-0.52 0.19 -0.79 0.76 -0.6 1.28L10.56 5.51Z | M10.5 8m-1.5 0a1.5 1.5 0 1 1 3 0a1.5 1.5 0 1 1 -3 0
Calculate  M19 3H5C3.9 3 3 3.9 3 5v14c0 1.1 0.9 2 2 2h14c1.1 0 2 -0.9 2 -2V5C21 3.9 20.1 3 19 3ZM13.56 6.53L13.56 6.53c0.29 -0.29 0.77 -0.29 1.06 0l0.88 0.88l0.88 -0.88c0.29 -0.29 0.77 -0.29 1.06 0l0 0c0.29 0.29 0.29 0.77 0 1.06l-0.88 0.88l0.88 0.88c0.29 0.29 0.29 0.77 0 1.06v0c-0.29 0.29 -0.77 0.29 -1.06 0L15.5 9.54l-0.88 0.88c-0.29 0.29 -0.77 0.29 -1.06 0l0 0c-0.29 -0.29 -0.29 -0.77 0 -1.06l0.88 -0.88l-0.88 -0.88C13.26 7.3 13.26 6.82 13.56 6.53ZM7 7.72h3.5c0.41 0 0.75 0.34 0.75 0.75v0c0 0.41 -0.34 0.75 -0.75 0.75H7c-0.41 0 -0.75 -0.34 -0.75 -0.75v0C6.25 8.06 6.59 7.72 7 7.72ZM10.75 16H9.5v1.25C9.5 17.66 9.16 18 8.75 18h0C8.34 18 8 17.66 8 17.25V16H6.75C6.34 16 6 15.66 6 15.25v0c0 -0.41 0.34 -0.75 0.75 -0.75H8v-1.25c0 -0.41 0.34 -0.75 0.75 -0.75h0c0.41 0 0.75 0.34 0.75 0.75v1.25h1.25c0.41 0 0.75 0.34 0.75 0.75v0C11.5 15.66 11.16 16 10.75 16ZM17.25 17.25h-3.5c-0.41 0 -0.75 -0.34 -0.75 -0.75l0 0c0 -0.41 0.34 -0.75 0.75 -0.75h3.5c0.41 0 0.75 0.34 0.75 0.75l0 0C18 16.91 17.66 17.25 17.25 17.25ZM17.25 14.75h-3.5C13.34 14.75 13 14.41 13 14v0c0 -0.41 0.34 -0.75 0.75 -0.75h3.5c0.41 0 0.75 0.34 0.75 0.75v0C18 14.41 17.66 14.75 17.25 14.75Z
Code  M8.7 15.9L4.8 12l3.9 -3.9c0.39 -0.39 0.39 -1.01 0 -1.4c-0.39 -0.39 -1.01 -0.39 -1.4 0l-4.59 4.59c-0.39 0.39 -0.39 1.02 0 1.41l4.59 4.6c0.39 0.39 1.01 0.39 1.4 0c0.39 -0.39 0.39 -1.01 0 -1.4ZM15.3 15.9l3.9 -3.9l-3.9 -3.9c-0.39 -0.39 -0.39 -1.01 0 -1.4c0.39 -0.39 1.01 -0.39 1.4 0l4.59 4.59c0.39 0.39 0.39 1.02 0 1.41l-4.59 4.6c-0.39 0.39 -1.01 0.39 -1.4 0c-0.39 -0.39 -0.39 -1.01 0 -1.4Z
Language  M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2ZM18.92 8h-2.95c-0.32 -1.25 -0.78 -2.45 -1.38 -3.56c1.84 0.63 3.37 1.91 4.33 3.56ZM12 4.04c0.83 1.2 1.48 2.53 1.91 3.96h-3.82c0.43 -1.43 1.08 -2.76 1.91 -3.96ZM4.26 14C4.1 13.36 4 12.69 4 12s0.1 -1.36 0.26 -2h3.38c-0.08 0.66 -0.14 1.32 -0.14 2s0.06 1.34 0.14 2L4.26 14ZM5.08 16h2.95c0.32 1.25 0.78 2.45 1.38 3.56c-1.84 -0.63 -3.37 -1.9 -4.33 -3.56ZM8.03 8L5.08 8c0.96 -1.66 2.49 -2.93 4.33 -3.56C8.81 5.55 8.35 6.75 8.03 8ZM12 19.96c-0.83 -1.2 -1.48 -2.53 -1.91 -3.96h3.82c-0.43 1.43 -1.08 2.76 -1.91 3.96ZM14.34 14L9.66 14c-0.09 -0.66 -0.16 -1.32 -0.16 -2s0.07 -1.35 0.16 -2h4.68c0.09 0.65 0.16 1.32 0.16 2s-0.07 1.34 -0.16 2ZM14.59 19.56c0.6 -1.11 1.06 -2.31 1.38 -3.56h2.95c-0.96 1.65 -2.49 2.93 -4.33 3.56ZM16.36 14c0.08 -0.66 0.14 -1.32 0.14 -2s-0.06 -1.34 -0.14 -2h3.38c0.16 0.64 0.26 1.31 0.26 2s-0.1 1.36 -0.26 2h-3.38Z
Psychology  M13 8.57c-0.79 0 -1.43 0.64 -1.43 1.43s0.64 1.43 1.43 1.43s1.43 -0.64 1.43 -1.43S13.79 8.57 13 8.57Z | M13.21 3c-3.84 -0.11 -7 2.87 -7.19 6.64L4.1 12.2C3.85 12.53 4.09 13 4.5 13H6v3c0 1.1 0.9 2 2 2h1v2c0 0.55 0.45 1 1 1h5c0.55 0 1 -0.45 1 -1v-3.68c2.44 -1.16 4.1 -3.68 4 -6.58C19.86 6.12 16.82 3.11 13.21 3ZM16 10c0 0.13 -0.01 0.26 -0.02 0.39l0.83 0.66c0.08 0.06 0.1 0.16 0.05 0.25l-0.8 1.39c-0.05 0.09 -0.16 0.12 -0.24 0.09l-0.99 -0.4c-0.21 0.16 -0.43 0.29 -0.67 0.39L14 13.83c-0.01 0.1 -0.1 0.17 -0.2 0.17h-1.6c-0.1 0 -0.18 -0.07 -0.2 -0.17l-0.15 -1.06c-0.25 -0.1 -0.47 -0.23 -0.68 -0.39l-0.99 0.4c-0.09 0.03 -0.2 0 -0.25 -0.09l-0.8 -1.39c-0.05 -0.08 -0.03 -0.19 0.05 -0.25l0.84 -0.66C10.01 10.26 10 10.13 10 10c0 -0.13 0.02 -0.27 0.04 -0.39L9.19 8.95c-0.08 -0.06 -0.1 -0.16 -0.05 -0.26l0.8 -1.38c0.05 -0.09 0.15 -0.12 0.24 -0.09l1 0.4c0.2 -0.15 0.43 -0.29 0.67 -0.39l0.15 -1.06C12.02 6.07 12.1 6 12.2 6h1.6c0.1 0 0.18 0.07 0.2 0.17l0.15 1.06c0.24 0.1 0.46 0.23 0.67 0.39l1 -0.4c0.09 -0.03 0.2 0 0.24 0.09l0.8 1.38c0.05 0.09 0.03 0.2 -0.05 0.26l-0.85 0.66C15.99 9.73 16 9.86 16 10Z
Draw  M18.85 10.39l1.06 -1.06c0.78 -0.78 0.78 -2.05 0 -2.83L18.5 5.09c-0.78 -0.78 -2.05 -0.78 -2.83 0l-1.06 1.06L18.85 10.39ZM13.19 7.56l-9.05 9.05C4.05 16.7 4 16.83 4 16.96v3.54C4 20.78 4.22 21 4.5 21h3.54c0.13 0 0.26 -0.05 0.35 -0.15l9.05 -9.05L13.19 7.56ZM19 17.5c0 2.19 -2.54 3.5 -5 3.5c-0.55 0 -1 -0.45 -1 -1s0.45 -1 1 -1c1.54 0 3 -0.73 3 -1.5c0 -0.47 -0.48 -0.87 -1.23 -1.2l1.48 -1.48C18.32 15.45 19 16.29 19 17.5ZM4.58 13.35C3.61 12.79 3 12.06 3 11c0 -1.8 1.89 -2.63 3.56 -3.36C7.59 7.18 9 6.56 9 6c0 -0.41 -0.78 -1 -2 -1C5.74 5 5.2 5.61 5.17 5.64C4.82 6.05 4.19 6.1 3.77 5.76C3.36 5.42 3.28 4.81 3.62 4.38C3.73 4.24 4.76 3 7 3c2.24 0 4 1.32 4 3c0 1.87 -1.93 2.72 -3.64 3.47C6.42 9.88 5 10.5 5 11c0 0.31 0.43 0.6 1.07 0.86L4.58 13.35Z
Workspaces  M6 13c-2.2 0 -4 1.8 -4 4s1.8 4 4 4s4 -1.8 4 -4S8.2 13 6 13ZM12 3C9.8 3 8 4.8 8 7s1.8 4 4 4s4 -1.8 4 -4S14.2 3 12 3ZM18 13c-2.2 0 -4 1.8 -4 4s1.8 4 4 4s4 -1.8 4 -4S20.2 13 18 13Z
Schedule  M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2ZM12 20c-4.42 0 -8 -3.58 -8 -8s3.58 -8 8 -8s8 3.58 8 8s-3.58 8 -8 8ZM11.78 7h-0.06c-0.4 0 -0.72 0.32 -0.72 0.72v4.72c0 0.35 0.18 0.68 0.49 0.86l4.15 2.49c0.34 0.2 0.78 0.1 0.98 -0.24c0.21 -0.34 0.1 -0.79 -0.25 -0.99l-3.87 -2.3L12.5 7.72c0 -0.4 -0.32 -0.72 -0.72 -0.72Z
CalendarToday  M20 3h-1L19 2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v1L7 3L7 2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v1L4 3c-1.1 0 -2 0.9 -2 2v16c0 1.1 0.9 2 2 2h16c1.1 0 2 -0.9 2 -2L22 5c0 -1.1 -0.9 -2 -2 -2ZM19 21L5 21c-0.55 0 -1 -0.45 -1 -1L4 8h16v12c0 0.55 -0.45 1 -1 1Z
FolderOpen  M20 6h-8l-1.41 -1.41C10.21 4.21 9.7 4 9.17 4L4 4c-1.1 0 -1.99 0.9 -1.99 2L2 18c0 1.1 0.9 2 2 2h16c1.1 0 2 -0.9 2 -2L22 8c0 -1.1 -0.9 -2 -2 -2ZM19 18L5 18c-0.55 0 -1 -0.45 -1 -1L4 9c0 -0.55 0.45 -1 1 -1h14c0.55 0 1 0.45 1 1v8c0 0.55 -0.45 1 -1 1Z
Style  M2.53 19.65l1.34 0.56v-9.03l-2.43 5.86c-0.41 1.02 0.08 2.19 1.09 2.61ZM22.03 15.95L17.07 3.98c-0.31 -0.75 -1.04 -1.21 -1.81 -1.23c-0.26 0 -0.53 0.04 -0.79 0.15L7.1 5.95c-0.75 0.31 -1.21 1.03 -1.23 1.8c-0.01 0.27 0.04 0.54 0.15 0.8l4.96 11.97c0.31 0.76 1.05 1.22 1.83 1.23c0.26 0 0.52 -0.05 0.77 -0.15l7.36 -3.05c1.02 -0.42 1.51 -1.59 1.09 -2.6ZM7.88 8.75c-0.55 0 -1 -0.45 -1 -1s0.45 -1 1 -1s1 0.45 1 1s-0.45 1 -1 1ZM5.88 19.75c0 1.1 0.9 2 2 2h1.45l-3.45 -8.34v6.34Z
ArrowUpward  M13 19V7.83l4.88 4.88c0.39 0.39 1.03 0.39 1.42 0c0.39 -0.39 0.39 -1.02 0 -1.41l-6.59 -6.59c-0.39 -0.39 -1.02 -0.39 -1.41 0l-6.6 6.58c-0.39 0.39 -0.39 1.02 0 1.41c0.39 0.39 1.02 0.39 1.41 0L11 7.83V19c0 0.55 0.45 1 1 1s1 -0.45 1 -1Z
DeleteOutline  M6 19c0 1.1 0.9 2 2 2h8c1.1 0 2 -0.9 2 -2L18 9c0 -1.1 -0.9 -2 -2 -2L8 7c-1.1 0 -2 0.9 -2 2v10ZM9 9h6c0.55 0 1 0.45 1 1v8c0 0.55 -0.45 1 -1 1L9 19c-0.55 0 -1 -0.45 -1 -1v-8c0 -0.55 0.45 -1 1 -1ZM15.5 4l-0.71 -0.71c-0.18 -0.18 -0.44 -0.29 -0.7 -0.29L9.91 3c-0.26 0 -0.52 0.11 -0.7 0.29L8.5 4L6 4c-0.55 0 -1 0.45 -1 1s0.45 1 1 1h12c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1h-2.5Z
ContentCopy  M15 20H5V7c0 -0.55 -0.45 -1 -1 -1h0C3.45 6 3 6.45 3 7v13c0 1.1 0.9 2 2 2h10c0.55 0 1 -0.45 1 -1v0C16 20.45 15.55 20 15 20ZM20 16V4c0 -1.1 -0.9 -2 -2 -2H9C7.9 2 7 2.9 7 4v12c0 1.1 0.9 2 2 2h9C19.1 18 20 17.1 20 16ZM18 16H9V4h9V16Z
Close  M18.3 5.71c-0.39 -0.39 -1.02 -0.39 -1.41 0L12 10.59L7.11 5.7c-0.39 -0.39 -1.02 -0.39 -1.41 0c-0.39 0.39 -0.39 1.02 0 1.41L10.59 12L5.7 16.89c-0.39 0.39 -0.39 1.02 0 1.41c0.39 0.39 1.02 0.39 1.41 0L12 13.41l4.89 4.89c0.39 0.39 1.02 0.39 1.41 0c0.39 -0.39 0.39 -1.02 0 -1.41L13.41 12l4.89 -4.89c0.38 -0.38 0.38 -1.02 0 -1.4Z
Edit  M3 17.46v3.04c0 0.28 0.22 0.5 0.5 0.5h3.04c0.13 0 0.26 -0.05 0.35 -0.15L17.81 9.94l-3.75 -3.75L3.15 17.1c-0.1 0.1 -0.15 0.22 -0.15 0.36ZM20.71 7.04c0.39 -0.39 0.39 -1.02 0 -1.41l-2.34 -2.34c-0.39 -0.39 -1.02 -0.39 -1.41 0l-1.83 1.83l3.75 3.75l1.83 -1.83Z
MoreHoriz  M6 10c-1.1 0 -2 0.9 -2 2s0.9 2 2 2s2 -0.9 2 -2s-0.9 -2 -2 -2ZM18 10c-1.1 0 -2 0.9 -2 2s0.9 2 2 2s2 -0.9 2 -2s-0.9 -2 -2 -2ZM12 10c-1.1 0 -2 0.9 -2 2s0.9 2 2 2s2 -0.9 2 -2s-0.9 -2 -2 -2Z
Inbox  M19 3H5C3.9 3 3 3.9 3 5v14c0 1.1 0.9 2 2 2h14c1.1 0 2 -0.9 2 -2V5C21 3.9 20.1 3 19 3ZM19 5v9h-3.56c-0.36 0 -0.68 0.19 -0.86 0.5C14.06 15.4 13.11 16 12 16s-2.06 -0.6 -2.58 -1.5C9.24 14.19 8.91 14 8.56 14H5V5H19Z
WarningAmber  M12 5.99L19.53 19L4.47 19L12 5.99M2.74 18c-0.77 1.33 0.19 3 1.73 3h15.06c1.54 0 2.5 -1.67 1.73 -3L13.73 4.99c-0.77 -1.33 -2.69 -1.33 -3.46 0L2.74 18ZM11 11v2c0 0.55 0.45 1 1 1s1 -0.45 1 -1v-2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1ZM11 16h2v2h-2Z
ViewKanban  M19 3H5C3.9 3 3 3.9 3 5v14c0 1.1 0.9 2 2 2h14c1.1 0 2 -0.9 2 -2V5C21 3.9 20.1 3 19 3ZM8 17L8 17c-0.55 0 -1 -0.45 -1 -1V8c0 -0.55 0.45 -1 1 -1h0c0.55 0 1 0.45 1 1v8C9 16.55 8.55 17 8 17ZM12 12L12 12c-0.55 0 -1 -0.45 -1 -1V8c0 -0.55 0.45 -1 1 -1h0c0.55 0 1 0.45 1 1v3C13 11.55 12.55 12 12 12ZM16 15L16 15c-0.55 0 -1 -0.45 -1 -1V8c0 -0.55 0.45 -1 1 -1h0c0.55 0 1 0.45 1 1v6C17 14.55 16.55 15 16 15Z
Remove  M18 13H6c-0.55 0 -1 -0.45 -1 -1s0.45 -1 1 -1h12c0.55 0 1 0.45 1 1s-0.45 1 -1 1Z
Pause  M8 19c1.1 0 2 -0.9 2 -2L10 7c0 -1.1 -0.9 -2 -2 -2s-2 0.9 -2 2v10c0 1.1 0.9 2 2 2ZM14 7v10c0 1.1 0.9 2 2 2s2 -0.9 2 -2L18 7c0 -1.1 -0.9 -2 -2 -2s-2 0.9 -2 2Z
SkipNext  M7.58 16.89l5.77 -4.07c0.56 -0.4 0.56 -1.24 0 -1.63L7.58 7.11C6.91 6.65 6 7.12 6 7.93v8.14c0 0.81 0.91 1.28 1.58 0.82ZM16 7v10c0 0.55 0.45 1 1 1s1 -0.45 1 -1V7c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1Z
WaterDrop  M12.66 2.58c-0.38 -0.33 -0.95 -0.33 -1.33 0C6.45 6.88 4 10.62 4 13.8c0 4.98 3.8 8.2 8 8.2s8 -3.22 8 -8.2C20 10.62 17.55 6.88 12.66 2.58ZM7.83 14c0.37 0 0.67 0.26 0.74 0.62c0.41 2.22 2.28 2.98 3.64 2.87c0.43 -0.02 0.79 0.32 0.79 0.75c0 0.4 -0.32 0.73 -0.72 0.75c-2.13 0.13 -4.62 -1.09 -5.19 -4.12C7.01 14.42 7.37 14 7.83 14Z
Air  M14.35 17.95c-0.28 0.89 -1.01 1.62 -1.9 1.9c-1.51 0.48 -2.94 -0.23 -3.59 -1.42C8.51 17.78 9.03 17 9.77 17h0.01c0.34 0 0.68 0.16 0.84 0.46c0.17 0.32 0.5 0.54 0.89 0.54c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1H3c-0.55 0 -1 -0.45 -1 -1v0c0 -0.55 0.45 -1 1 -1h8.5C13.46 14 15 15.9 14.35 17.95ZM18.91 5.67c-0.29 -1.26 -1.32 -2.29 -2.58 -2.58c-1.76 -0.4 -3.37 0.53 -4.02 1.98C12 5.74 12.48 6.5 13.21 6.5h0c0.39 0 0.75 -0.22 0.9 -0.57C14.34 5.38 14.87 5 15.5 5C16.33 5 17 5.67 17 6.5S16.33 8 15.5 8H3C2.45 8 2 8.45 2 9v0c0 0.55 0.45 1 1 1h12.5C17.7 10 19.43 7.96 18.91 5.67ZM18.4 11L3 11c-0.55 0 -1 0.45 -1 1v0c0 0.55 0.45 1 1 1h15.5c0.83 0 1.5 0.67 1.5 1.5c0 0.63 -0.38 1.16 -0.93 1.39c-0.36 0.15 -0.57 0.51 -0.57 0.9v0c0 0.73 0.76 1.21 1.43 0.91c1.43 -0.64 2.35 -2.21 2 -3.93C21.59 12.13 20.07 11 18.4 11Z
GraphicEq  M8 18c0.55 0 1 -0.45 1 -1L9 7c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v10c0 0.55 0.45 1 1 1ZM12 22c0.55 0 1 -0.45 1 -1L13 3c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v18c0 0.55 0.45 1 1 1ZM4 14c0.55 0 1 -0.45 1 -1v-2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v2c0 0.55 0.45 1 1 1ZM16 18c0.55 0 1 -0.45 1 -1L17 7c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v10c0 0.55 0.45 1 1 1ZM19 11v2c0 0.55 0.45 1 1 1s1 -0.45 1 -1v-2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1Z
VolumeOff  M3.63 3.63c-0.39 0.39 -0.39 1.02 0 1.41L7.29 8.7L7 9L4 9c-0.55 0 -1 0.45 -1 1v4c0 0.55 0.45 1 1 1h3l3.29 3.29c0.63 0.63 1.71 0.18 1.71 -0.71v-4.17l4.18 4.18c-0.49 0.37 -1.02 0.68 -1.6 0.91c-0.36 0.15 -0.58 0.53 -0.58 0.92c0 0.72 0.73 1.18 1.39 0.91c0.8 -0.33 1.55 -0.77 2.22 -1.31l1.34 1.34c0.39 0.39 1.02 0.39 1.41 0c0.39 -0.39 0.39 -1.02 0 -1.41L5.05 3.63c-0.39 -0.39 -1.02 -0.39 -1.42 0ZM19 12c0 0.82 -0.15 1.61 -0.41 2.34l1.53 1.53c0.56 -1.17 0.88 -2.48 0.88 -3.87c0 -3.83 -2.4 -7.11 -5.78 -8.4c-0.59 -0.23 -1.22 0.23 -1.22 0.86v0.19c0 0.38 0.25 0.71 0.61 0.85C17.18 6.54 19 9.06 19 12ZM10.29 5.71l-0.17 0.17L12 7.76L12 6.41c0 -0.89 -1.08 -1.33 -1.71 -0.7ZM16.5 12c0 -1.77 -1.02 -3.29 -2.5 -4.03v1.79l2.48 2.48c0.01 -0.08 0.02 -0.16 0.02 -0.24Z
Flip  M15 21h2v-2h-2v2ZM19 9h2L21 7h-2v2ZM3 5v14c0 1.1 0.9 2 2 2h3c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1L6 19c-0.55 0 -1 -0.45 -1 -1L5 6c0 -0.55 0.45 -1 1 -1h2c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1L5 3c-1.1 0 -2 0.9 -2 2ZM19 3v2h2c0 -1.1 -0.9 -2 -2 -2ZM12 23c0.55 0 1 -0.45 1 -1L13 2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v20c0 0.55 0.45 1 1 1ZM19 17h2v-2h-2v2ZM15 5h2L17 3h-2v2ZM19 13h2v-2h-2v2ZM19 21c1.1 0 2 -0.9 2 -2h-2v2Z
AddAPhoto  M3 8c0 0.55 0.45 1 1 1s1 -0.45 1 -1V6h2c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1H5V2c0 -0.55 -0.45 -1 -1 -1s-1 0.45 -1 1v2H1c-0.55 0 -1 0.45 -1 1s0.45 1 1 1h2v2Z | M13 14m-3 0a3 3 0 1 1 6 0a3 3 0 1 1 -6 0 | M21 6h-3.17l-1.24 -1.35c-0.37 -0.41 -0.91 -0.65 -1.47 -0.65h-6.4c0.17 0.3 0.28 0.63 0.28 1c0 1.1 -0.9 2 -2 2L6 7v1c0 1.1 -0.9 2 -2 2c-0.37 0 -0.7 -0.11 -1 -0.28L3 20c0 1.1 0.9 2 2 2h16c1.1 0 2 -0.9 2 -2L23 8c0 -1.1 -0.9 -2 -2 -2ZM13 19c-2.76 0 -5 -2.24 -5 -5s2.24 -5 5 -5s5 2.24 5 5s-2.24 5 -5 5Z
CalendarViewMonth  M20 4H4C2.9 4 2 4.9 2 6v12c0 1.1 0.9 2 2 2h16c1.1 0 2 -0.9 2 -2V6C22 4.9 21.1 4 20 4ZM8 11H4V6h4V11ZM14 11h-4V6h4V11ZM20 11h-4V6h4V11ZM8 18H4v-5h4V18ZM14 18h-4v-5h4V18ZM20 18h-4v-5h4V18Z
LocalFireDepartment  M12 12.9l-2.03 2c-0.46 0.46 -0.82 1.03 -0.93 1.67C8.74 18.41 10.18 20 12 20s3.26 -1.59 2.96 -3.42c-0.11 -0.64 -0.46 -1.22 -0.93 -1.67L12 12.9Z | M15.56 6.55L15.56 6.55C14.38 8.02 12 7.19 12 5.3V3.77c0 -0.8 -0.89 -1.28 -1.55 -0.84C8.12 4.49 4 7.97 4 13c0 2.92 1.56 5.47 3.89 6.86c-0.71 -1.02 -1.06 -2.31 -0.81 -3.68c0.19 -1.04 0.75 -1.98 1.51 -2.72l2.71 -2.67c0.39 -0.38 1.01 -0.38 1.4 0l2.73 2.69c0.74 0.73 1.3 1.65 1.48 2.68c0.25 1.36 -0.07 2.64 -0.77 3.66c1.89 -1.15 3.29 -3.06 3.71 -5.3c0.61 -3.27 -0.81 -6.37 -3.22 -8.1C16.3 6.17 15.83 6.22 15.56 6.55Z
Share  M18 16.08c-0.76 0 -1.44 0.3 -1.96 0.77L8.91 12.7c0.05 -0.23 0.09 -0.46 0.09 -0.7s-0.04 -0.47 -0.09 -0.7l7.05 -4.11c0.54 0.5 1.25 0.81 2.04 0.81c1.66 0 3 -1.34 3 -3s-1.34 -3 -3 -3s-3 1.34 -3 3c0 0.24 0.04 0.47 0.09 0.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0 -3 1.34 -3 3s1.34 3 3 3c0.79 0 1.5 -0.31 2.04 -0.81l7.12 4.16c-0.05 0.21 -0.08 0.43 -0.08 0.65c0 1.61 1.31 2.92 2.92 2.92s2.92 -1.31 2.92 -2.92s-1.31 -2.92 -2.92 -2.92Z
Image  M21 19V5c0 -1.1 -0.9 -2 -2 -2H5c-1.1 0 -2 0.9 -2 2v14c0 1.1 0.9 2 2 2h14c1.1 0 2 -0.9 2 -2ZM8.9 13.98l2.1 2.53l3.1 -3.99c0.2 -0.26 0.6 -0.26 0.8 0.01l3.51 4.68c0.25 0.33 0.01 0.8 -0.4 0.8H6.02c-0.42 0 -0.65 -0.48 -0.39 -0.81L8.12 14c0.19 -0.26 0.57 -0.27 0.78 -0.02Z
Search  M15.5 14h-0.79l-0.28 -0.27c1.2 -1.4 1.82 -3.31 1.48 -5.34c-0.47 -2.78 -2.79 -5 -5.59 -5.34c-4.23 -0.52 -7.79 3.04 -7.27 7.27c0.34 2.8 2.56 5.12 5.34 5.59c2.03 0.34 3.94 -0.28 5.34 -1.48l0.27 0.28v0.79l4.25 4.25c0.41 0.41 1.08 0.41 1.49 0c0.41 -0.41 0.41 -1.08 0 -1.49L15.5 14ZM9.5 14C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5S14 7.01 14 9.5S11.99 14 9.5 14Z
Stop  M8 6h8c1.1 0 2 0.9 2 2v8c0 1.1 -0.9 2 -2 2H8c-1.1 0 -2 -0.9 -2 -2V8c0 -1.1 0.9 -2 2 -2Z
LightMode  M12 7c-2.76 0 -5 2.24 -5 5s2.24 5 5 5s5 -2.24 5 -5S14.76 7 12 7L12 7ZM2 13l2 0c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1l-2 0c-0.55 0 -1 0.45 -1 1S1.45 13 2 13ZM20 13l2 0c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1l-2 0c-0.55 0 -1 0.45 -1 1S19.45 13 20 13ZM11 2v2c0 0.55 0.45 1 1 1s1 -0.45 1 -1V2c0 -0.55 -0.45 -1 -1 -1S11 1.45 11 2ZM11 20v2c0 0.55 0.45 1 1 1s1 -0.45 1 -1v-2c0 -0.55 -0.45 -1 -1 -1C11.45 19 11 19.45 11 20ZM5.99 4.58c-0.39 -0.39 -1.03 -0.39 -1.41 0c-0.39 0.39 -0.39 1.03 0 1.41l1.06 1.06c0.39 0.39 1.03 0.39 1.41 0s0.39 -1.03 0 -1.41L5.99 4.58ZM18.36 16.95c-0.39 -0.39 -1.03 -0.39 -1.41 0c-0.39 0.39 -0.39 1.03 0 1.41l1.06 1.06c0.39 0.39 1.03 0.39 1.41 0c0.39 -0.39 0.39 -1.03 0 -1.41L18.36 16.95ZM19.42 5.99c0.39 -0.39 0.39 -1.03 0 -1.41c-0.39 -0.39 -1.03 -0.39 -1.41 0l-1.06 1.06c-0.39 0.39 -0.39 1.03 0 1.41s1.03 0.39 1.41 0L19.42 5.99ZM7.05 18.36c0.39 -0.39 0.39 -1.03 0 -1.41c-0.39 -0.39 -1.03 -0.39 -1.41 0l-1.06 1.06c-0.39 0.39 -0.39 1.03 0 1.41s1.03 0.39 1.41 0L7.05 18.36Z
TrackChanges  M18.32 5.68c-0.36 0.36 -0.39 0.92 -0.07 1.32c1.45 1.82 2.21 4.31 1.53 6.92c-0.79 3.05 -3.18 5.33 -6.21 5.94C8.47 20.87 4 16.93 4 12c0 -4.08 3.05 -7.44 7 -7.93v2.02c-3.13 0.53 -5.43 3.46 -4.93 6.83c0.39 2.61 2.56 4.71 5.18 5.03C14.89 18.4 18 15.56 18 12c0 -1.25 -0.38 -2.4 -1.03 -3.36c-0.34 -0.5 -1.07 -0.53 -1.5 -0.11l-0.01 0.01c-0.34 0.34 -0.37 0.87 -0.11 1.27c0.6 0.92 0.84 2.1 0.49 3.32c-0.39 1.37 -1.54 2.46 -2.94 2.77c-2.6 0.57 -4.9 -1.39 -4.9 -3.9c0 -1.86 1.28 -3.41 3 -3.86v2.14c-0.6 0.35 -1 0.98 -1 1.72c0 1.1 0.9 2 2 2s2 -0.9 2 -2c0 -0.74 -0.4 -1.38 -1 -1.72V2.71c0 -0.39 -0.32 -0.71 -0.71 -0.71c-5.36 -0.2 -9.98 4.06 -10.27 9.4c-0.36 6.55 5.41 11.82 12.01 10.4c3.88 -0.83 6.88 -3.8 7.75 -7.67c0.71 -3.16 -0.2 -6.16 -1.97 -8.37c-0.37 -0.47 -1.07 -0.5 -1.49 -0.08Z
MenuBook  M17.5 4.5c-1.95 0 -4.05 0.4 -5.5 1.5c-1.45 -1.1 -3.55 -1.5 -5.5 -1.5c-1.45 0 -2.99 0.22 -4.28 0.79C1.49 5.62 1 6.33 1 7.14l0 11.28c0 1.3 1.22 2.26 2.48 1.94C4.46 20.11 5.5 20 6.5 20c1.56 0 3.22 0.26 4.56 0.92c0.6 0.3 1.28 0.3 1.87 0c1.34 -0.67 3 -0.92 4.56 -0.92c1 0 2.04 0.11 3.02 0.36c1.26 0.33 2.48 -0.63 2.48 -1.94l0 -11.28c0 -0.81 -0.49 -1.52 -1.22 -1.85C20.49 4.72 18.95 4.5 17.5 4.5ZM21 17.23c0 0.63 -0.58 1.09 -1.2 0.98c-0.75 -0.14 -1.53 -0.2 -2.3 -0.2c-1.7 0 -4.15 0.65 -5.5 1.5V8c1.35 -0.85 3.8 -1.5 5.5 -1.5c0.92 0 1.83 0.09 2.7 0.28c0.46 0.1 0.8 0.51 0.8 0.98V17.23Z | M13.98 11.01c-0.32 0 -0.61 -0.2 -0.71 -0.52c-0.13 -0.39 0.09 -0.82 0.48 -0.94c1.54 -0.5 3.53 -0.66 5.36 -0.45c0.41 0.05 0.71 0.42 0.66 0.83c-0.05 0.41 -0.42 0.71 -0.83 0.66c-1.62 -0.19 -3.39 -0.04 -4.73 0.39C14.13 10.99 14.05 11.01 13.98 11.01Z | M13.98 13.67c-0.32 0 -0.61 -0.2 -0.71 -0.52c-0.13 -0.39 0.09 -0.82 0.48 -0.94c1.53 -0.5 3.53 -0.66 5.36 -0.45c0.41 0.05 0.71 0.42 0.66 0.83c-0.05 0.41 -0.42 0.71 -0.83 0.66c-1.62 -0.19 -3.39 -0.04 -4.73 0.39C14.13 13.66 14.05 13.67 13.98 13.67Z | M13.98 16.33c-0.32 0 -0.61 -0.2 -0.71 -0.52c-0.13 -0.39 0.09 -0.82 0.48 -0.94c1.53 -0.5 3.53 -0.66 5.36 -0.45c0.41 0.05 0.71 0.42 0.66 0.83c-0.05 0.41 -0.42 0.7 -0.83 0.66c-1.62 -0.19 -3.39 -0.04 -4.73 0.39C14.13 16.32 14.05 16.33 13.98 16.33Z
DragIndicator  M11 18c0 1.1 -0.9 2 -2 2s-2 -0.9 -2 -2s0.9 -2 2 -2s2 0.9 2 2ZM9 10c-1.1 0 -2 0.9 -2 2s0.9 2 2 2s2 -0.9 2 -2s-0.9 -2 -2 -2ZM9 4c-1.1 0 -2 0.9 -2 2s0.9 2 2 2s2 -0.9 2 -2s-0.9 -2 -2 -2ZM15 8c1.1 0 2 -0.9 2 -2s-0.9 -2 -2 -2s-2 0.9 -2 2s0.9 2 2 2ZM15 10c-1.1 0 -2 0.9 -2 2s0.9 2 2 2s2 -0.9 2 -2s-0.9 -2 -2 -2ZM15 16c-1.1 0 -2 0.9 -2 2s0.9 2 2 2s2 -0.9 2 -2s-0.9 -2 -2 -2Z
History  M13.26 3C8.17 2.86 4 6.95 4 12L2.21 12c-0.45 0 -0.67 0.54 -0.35 0.85l2.79 2.8c0.2 0.2 0.51 0.2 0.71 0l2.79 -2.8c0.31 -0.31 0.09 -0.85 -0.36 -0.85L6 12c0 -3.9 3.18 -7.05 7.1 -7c3.72 0.05 6.85 3.18 6.9 6.9c0.05 3.91 -3.1 7.1 -7 7.1c-1.61 0 -3.1 -0.55 -4.28 -1.48c-0.4 -0.31 -0.96 -0.28 -1.32 0.08c-0.42 0.42 -0.39 1.13 0.08 1.49C9 20.29 10.91 21 13 21c5.05 0 9.14 -4.17 9 -9.26c-0.13 -4.69 -4.05 -8.61 -8.74 -8.74ZM12.75 8c-0.41 0 -0.75 0.34 -0.75 0.75v3.68c0 0.35 0.19 0.68 0.49 0.86l3.12 1.85c0.36 0.21 0.82 0.09 1.03 -0.26c0.21 -0.36 0.09 -0.82 -0.26 -1.03l-2.88 -1.71v-3.4c0 -0.4 -0.34 -0.74 -0.75 -0.74Z
Delete  M6 19c0 1.1 0.9 2 2 2h8c1.1 0 2 -0.9 2 -2V9c0 -1.1 -0.9 -2 -2 -2H8c-1.1 0 -2 0.9 -2 2v10ZM18 4h-2.5l-0.71 -0.71c-0.18 -0.18 -0.44 -0.29 -0.7 -0.29H9.91c-0.26 0 -0.52 0.11 -0.7 0.29L8.5 4H6c-0.55 0 -1 0.45 -1 1s0.45 1 1 1h12c0.55 0 1 -0.45 1 -1s-0.45 -1 -1 -1Z
```

</details>

<details>
<summary>Vector attribution and license for the path register</summary>

AndroidX Compose Material icons, The Android Open Source Project, based on Google Material icons. Modified here by converting Android vector commands to SVG path data, preserving path boundaries. Carry this notice and the license into the distributed Web icon notice in VP02.

```text

                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS
```

</details>
