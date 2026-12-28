# Bejonb Web — iPhone-first Web App Design

- **Date:** 2026-12-23
- **Source of truth:** `/Users/parsosa/Documents/PulseAndroidAlpha` @ `main` / `2b6c62a` (`v1.0.0-rc.2`, public flavor)
- **Status:** decisions confirmed 2026-12-23, shared Settings redesign and full-app polish proposed 2026-12-25

---

## 1. Goal

Port **Bejonb (بجنب)** — the Persian-first daily planner, focus timer, tri-calendar and review-box Android app — to an installable **PWA that feels native on iPhone Safari**: every screen, gesture and transition from the Android app, running at display refresh rate, loading fast over a phone network, and working offline from the first visit.

"One by one" is the delivery rule: the port ships in milestones, each one independently usable and tested. Preserve the 1:1 port except for the scoped changes in §§4.1–4.2.

### Success criteria (release gates)

| Area | Target |
|---|---|
| Feature parity | Every item marked **Port** or **Web equivalent** in §3 works end to end; dropped items are documented |
| Motion | Zero dropped interaction frames on an iPhone (60 Hz, 120 Hz where offered) during pager, swipe-row, week↔month and sheet gestures |
| Cold load (Today, first visit) | ≤ 200 KB compressed total; LCP ≤ 1.5 s on a slow-4G profile, LCP ≤ 1.0 s on an iPhone on Wi-Fi |
| Runtime | No long task > 50 ms during gestures; INP ≤ 100 ms; CLS ≤ 0.02 |
| Offline | After the first visit the whole app runs with no network; data survives reloads; backup round-trips with Android |
| Accessibility | axe: no serious/critical issues on the four tabs; 200 % text usable; `prefers-reduced-motion` respected |
| Data compatibility | Import/export Android `UniversalBackupSnapshot` schema v1–v3 |

### Non-goals

- No backend, accounts, cloud sync or analytics. This is the **public** edition's local-first behavior.
- No personal-edition features: Cloudflare sync, Medofast score, seeded 53-day plan, medical translation localizer.
- No Android-only capabilities that iOS web cannot do (see §3 dropped rows).
- No English UI, no light-mode-first redesign, no new brand.

---

## 2. Platform decisions

| Decision | Choice | Why |
|---|---|---|
| Repo | Monorepo `theParsosa/Bejonb` (existing repository). Use `apps/web/` for web paths, `apps/android/` for Android and `apps/desktop/` for the future desktop shell. Settings task prefixes resolve from the monorepo root. | One repo holds Android, web and the future desktop apps so the shared web build and domain rules have a single home; Android changes have a separate implementation track. |
| Framework | **Svelte 5 (runes) + Vite 7 + TypeScript strict** | compiled DOM ops, ~10 KB runtime, no VDOM re-render cost; zero animation dependencies; closest achievable fidelity to Android's Compose look, Persian copy and motion within the iPhone weight budget (Android `Theme.kt` tokens, domain rules and fixtures are ported 1:1) |
| Desktop (future) | **Tauri 2** shell in `bejonb-desktop/` for Windows/macOS, reusing the production `bejonb-web/dist` build and the pure TypeScript domain | small native app around the OS webview; same UI, tokens and behavior without forking; native integrations can be added later. Not part of v1 deliverables. |
| Router | tiny hand-written History-API router + lazy route imports | 4 routes; no router library payload |
| Storage | IndexedDB (one atomic state document + a blob store for photos) | local-first, large quota, transactional |
| PWA | `vite-plugin-pwa` (Workbox generateSW), manifest + service worker | offline shell, installable, update prompt |
| Tests | Vitest, Playwright **WebKit** with iPhone device profiles, axe-core | WebKit is the real engine; Chromium-only tests hide Safari bugs |
| Hosting | Cloudflare Pages, static `dist/`, SPA fallback (`_redirects`) | free, CDN, preview deployments per PR; same vendor as existing worker |
| Package manager | pnpm, Node 22 LTS | fast, lockfile |
| Browser baseline | **iOS Safari 17.4+** (installed PWA); graceful degradation down to 16.4 | `linear()` easing (17.2), Web Push only if ever added; 17+ covers ~95 % of current iPhones |
| Motion engine | own ~2 KB kernel: spring → CSS `linear()` easing, rAF gesture driver writing transforms directly | no GSAP/Framer; compositor runs idle animations off the main thread |

Rejected alternatives: **Compose Multiplatform / Kotlin Multiplatform UI** — closest to the Android code on paper, but the web target runs through a Canvas/Wasm runtime: it needs WasmGC (outside the iOS 17.4 baseline), ships far more than the 200 KB budget, exposes no DOM accessibility tree, and cannot guarantee the 120 Hz gesture gate on iPhone Safari; it could not reuse the Android Compose code without a rewrite either. **React/Next** — 45 KB+ runtime and re-render cost for zero benefit in an offline single-user app; **Kotlin/JS** — large bundles, toolchain risk, no reusable Android UI anyway; **vanilla TS** — the 1:1 port has ~40 components; hand-written DOM diffing would cost more code than Svelte's 10 KB. **Chosen:** Svelte 5 + Vite static PWA with a Tauri 2 desktop shell later, because it reproduces Android's exact tokens, Persian copy, state machines and motion curves while keeping iOS Safari fast, accessible and offline-capable.

---

## 3. Feature parity matrix

Legend: **Port** = same behavior as Android · **Web eq.** = same outcome, different mechanism · **Dropped** = not possible/not needed with reason and replacement.

| Android (public) | Web implementation | Status |
|---|---|---|
| Today dashboard: header, week strip, hero + ring, insight bar, next action, task rows, floor shield, completed section, goal countdown, onboarding, story card | preserve the same actions with the compact hierarchy and distinct empty states in §4.2 | Port |
| Week strip drag ↔ Jalali month calendar | vertical pointer drag, progress 0..1, spring | Port (gesture) |
| Task complete / swipe | SwipeRow reveal + undo snackbar queue | Port |
| Quick add FAB + task editor + live NLP chips + manual-override flags | `<dialog>`-style bottom sheet, same parser in TS | Port |
| Recurrence (`DAILY`, `WEEKDAYS`, `SPECIFIC_DAYS`, `WEEKLY`, `MONTHLY`, `INTERVAL_DAYS`, `intervalHours`, end date), skip occurrence, 3-scope edit/delete | domain port | Port |
| Priorities P1–P4, groups (subjects), goals | domain port | Port |
| Time / date / duration pickers (clock dial, Jalali date grid, duration slider) | touch dial + grid + slider, with accessible typed fallback | Port |
| Plan: LIST / CALENDAR / KANBAN / REVIEW modes, today/week/month/all timeframes, subject filter, day caps, burnup, overdue auto-triage, long-press multi-select + batch move + undo | same; Playwright-tested gestures | Port |
| Tri-calendar: Jalali + Gregorian + Hijri, occasions (national/ancient, religious, world, on-this-day biographies), category filters, holiday marks, direct add-task on a day | same | Port |
| Focus timer: full-screen ring, pause/resume, +1/+5 min, finish, Pomodoro rounds/phases, skip break, completion dialog, recovery prompt, ambient audio, chimes | deadline-anchored timer persisted across tab suspension/reload; Screen Wake Lock; MediaSession; AudioContext/HTMLAudio | **Web eq.** (background limits §8) |
| Review box: flagged tasks and follow-ups, SM-2 cards, flip/review session, subjects, due counts, photo attachment | same; photo via `<input type=file accept=image/* capture>`, compressed on canvas, Blob in IndexedDB | Port |
| Analytics: focus rhythm bars, activity heatmap, weekly reflection, subject progress, mock results | same | Port |
| Distraction tracking (`UsageStatsManager`) | — | **Dropped** — no web API for foreground app usage. No replacement in v1. |
| Mock results / Medofast score | manual mock entry stays; Medofast was personal-edition only | manual Port · Medofast dropped |
| Story generator + share sheet | same generator; canvas → PNG → `navigator.share({files})`, download fallback | **Web eq.** |
| Backup export/import JSON schema v3, preview → confirm, merge LWW | identical schema, same engine | Port |
| Settings, demo mode, skippable onboarding, eight paired palettes, OLED, calm motion, essential filter, Review and FAB position | Shared categories and live controls (§4.1), no wallpaper control on Web | Port · dynamic color dropped |
| Daily focus target (planned on both platforms) | Logged minutes for today, off by default. Separate from group targets and plan capacity. | Shared redesign |
| Daily reminder via AlarmManager | **in-app** reminder banner + optional Notification when open | **Web eq.** — no scheduled notification without a push server |
| Selected device calendar display (read-only public UI) | **.ics export** of the selected day; no device-calendar read | **Web eq.** (export only) |
| Glance widgets (small, medium) | — | **Dropped** — no iOS home-screen widget API for PWAs. Manifest shortcuts + app icon only. |
| Quick Settings tile | — | **Dropped** |
| In-app GitHub update check | service-worker update prompt ("نسخه جدید آماده‌ست") | **Web eq.** |
| AI assistant: BYOK providers + zero-key copy/paste, proposal checklist, transactional apply | zero-key always works; BYOK through `fetch` (provider CORS may block — fallback hint to zero-key); key kept in IndexedDB | **Web eq.** |
| Notifications (timer, review) | Notification API + `showNotification` while the document is alive; no service-worker push | **Web eq.** |
| Haptics | `navigator.vibrate` is unsupported on iOS → no-op | **Dropped** (safe no-op) |
| Android BackHandler | `history.pushState`/`popstate`: back closes overlay → returns to Today | **Web eq.** |

---

## 4. Information architecture

```
/ (redirect) → /today
/today        tab 0   (default)
/calendar     tab 1
/plan         tab 2   – review box is embedded here as plan review mode (same as Android)
/analytics    tab 3
```

- One document. Overlays are **not** routes: `overlay = settings | focus | story` kept in a shell store and pushed to history (`pushState({overlay})`), so back closes them.
- Tab switches push history entries; `popstate` while on a non-today tab returns to `/today` (mirrors Android BackHandler).
- The tab pager is a native horizontal scroll container with CSS scroll-snap. The bottom **floating dock** (4 tabs + separate circular `+` FAB) hides on scroll-down and returns on scroll-up / tab change, exactly like Android. FAB side follows `fabOnRight`.
- Sheets: task editor, backlog recovery, pomodoro launcher, subject manager, goal editor, calendar sync sheet, AI assistant, Story preview, install hint. One shared `Sheet` primitive (drag-to-dismiss, snap, backdrop, focus trap).
- Overlays (full-screen): Focus timer, Settings.
- Safe-area aware: `viewport-fit=cover`, `env(safe-area-inset-*)` padding on dock, sheets, headers.
- Keyboard: sheets use `visualViewport` for inset; content scrolls; inputs never hidden behind the keyboard.
- Session state (selected tab, selected date) persists in `sessionStorage`; data in IndexedDB.

### 4.1 Shared Settings redesign

The [M8 Settings plan](../plans/2026-12-23-bejonb-web-implementation-plan.md#task-81--android--web-settings-redesign) defines exact Persian copy, row order, controls, platform exceptions and test cases. The new design applies to public Android and Web. Keep the remaining changes scoped to §4.2. Use one RTL overlay with seven compact sections, one expanded at a time, and the existing shared pickers and sheets. Back closes the top surface first. Return focus to the opener and keep the previous tab and scroll position. Save immediate choices through a single writer, revert on failure, and confirm destructive actions.

| Order | Section | Outcome |
|---|---|---|
| 1 | امروز و برنامه‌ریزی | P1 default, physical FAB side, optional Review and groups. Hiding Review preserves cards. |
| 2 | تمرکز و صدا | Optional daily focus target, independent ambience, effects and bell. Show real logged progress on Today. |
| 3 | تقویم و مناسبت‌ها | Shared persistent category selection. Android reads explicitly chosen calendars. Web exports the selected day as an ICS file. |
| 4 | یادآوری و اعلان‌ها | Android local alarm and OS controls. Web due-today banner and permission-aware notices while open. |
| 5 | ظاهر و حرکت | System/light/dark, eight preset pairs, dark-only OLED, reduced motion and Android 12+ wallpaper colour. |
| 6 | داده‌ها و حریم خصوصی | Export, reviewed restore, zero-key/BYOK setup and Android usage-access status. |
| 7 | راهنما و درباره بجنب | Replay, demo, Web install guidance and platform-specific update actions. |

Only expose working controls. No cloud hero, inactive rows, standalone accent override, background-delivery promise or two-way calendar claim. Android demo shares device preferences and blocks real-database backup actions. Web demo has its own snapshot and operates on that snapshot only. Never transfer OS grants, AI config, credentials or calendar account IDs. Pending hardware checks remain in [M9 RC](../../qa/M9.md).

### 4.2 Full-app polish

The [Full-App Audit & Polish Plan](../plans/2026-12-23-bejonb-web-implementation-plan.md#full-app-audit--polish-plan) records observations separately from proposed behavior. W01–W09 supplement upcoming milestones. Other Web P0/P1 work follows 8.7 before M9. Public Android has a separate backlog. §4.1 remains the sole Settings contract. The following refinements preserve local storage, v3 interchange, current dependencies, transfer budgets and the platform exclusions above.

| Surface | Proposed behavior |
|---|---|
| Shell and first run | Keep four RTL tabs, the separate FAB and skippable onboarding. Show the first-task action before optional prompts. Keep one modal active for interaction. Restore focus, protect changed drafts, announce failures in the active layer and pause inaccessible undo. Reserve dock, timer, keyboard and safe-area space. |
| Today and capture | Start a task on the active view’s selected day. Confirm only durable saves. Separate empty, filtered, no essentials and finished states. Keep a single actionable suggestion with cycling, notes and independent copies. Preserve mixed titles verbatim with isolated display runs. |
| Calendar | Use the device IANA zone for Today, Plan, Calendar and timed export. Tehran remains an explicit test fixture. Honor manually selected dates across midnight and use the same effective dates for restored plans everywhere. Android device-event markers cover the same local days as the event list, including all-day records. Web exports only the selected day. Keep Gregorian labels in isolated ASCII. |
| Layout | Require 48×48 CSS px or dp targets. If seven dates cannot fit, use week-grouped day rows with equivalent navigation. Keep 200% text usable, alternative buttons for gestures, and non-color state cues. Test rendered contrast across all eight light/dark pairs and OLED. |
| Plan and recurrence | Separate inbox, overdue and dated work. Inspect before moving. Use one canonical completion per occurrence, preserve IN_PROGRESS and tracked minutes, distinguish source and destination and undo the whole validated batch. Support inclusive ends. Hourly metadata creates no extra daily rows. |
| Focus | Allow linked focus and free Pomodoro. Keep one visible timer across mini and full views. Log each WORK once on its local start day. Only linked work changes the original occurrence’s actual minutes. Recover one elapsed phase and require acknowledgement before advancing after suspension. |
| Review | Keep flagged tasks and scheduled follow-ups separate from SM-2 cards. Derive intervals from the grading day. Advance only after a saved grade. Keep text readable when a restored photo is unavailable. |
| Analytics and Story | Separate logged focus from completed estimates and name the time window. Validate finite manual percentages from 0 to 100. Story uses the greater duration with its source labelled and an explicit no-plan state. Share only the current preview. |
| AI proposals | Show real local targets and the selected changes. Require opt-in for each deletion. Reject stale writes atomically. Keep offline paste available independently of provider setup. |

---

## 5. Visual system

**Single source:** `app/src/main/kotlin/com/bejonb/ui/designsystem/Theme.kt` color schemes and `BejonbAccentPresets`. They are mechanically converted to CSS custom properties — no re-picking colours.

- **8 presets** keyed by the same ids: `bejonb` («بجنب» default), `lavender`, `warm_paper`, `iris`, `teal`, `ocean`, `rose`, `amber`.
- Each preset = light + dark `ColorScheme` token set (surface, surfaceContainerLowest…Highest, primary/primaryContainer, secondary, tertiary, outline, on* roles…).
- Default brand anchors: dark `bg #0F121A`, `surface #1B202E`, `primary #B5C7F2`, `primaryContainer #2B3B61`, `secondary #F48FA0`, `secondaryContainer #692234`, `tertiary #F29B8E`; light `bg #FBF8F7`, `primary #243150`, `secondary #C4455E`, `tertiary #B53029`.
- **Mode:** `system | light | dark` (media query), `oledBlack` overrides dark backgrounds to `#000`, `calmMotion` → motion-reduce tokens.
- **Type:** Estedad (variable) subset to Persian + Latin + digits + ZWNJ + bidi controls. One preloaded woff2 (~85 KB target) instead of Android's 2.2 MB of TTFs. `font-display: swap` + fallback metric `size-adjust` to keep CLS ≤ 0.02. Fallback stack: `Estedad, Vazirmatn, Tahoma, sans-serif`.
- **Shape & spacing:** port `BejonbShapes` radii and 4 px spacing scale as CSS vars. 48 px minimum touch target.
- **Background:** the Today ambient multi-hue glow is pure CSS radial gradients (no image), static unless motion is allowed.
- **Brand assets:** `docs/brand/bejonb_logo_color.png` → WebP (64/128 px) for in-app; iOS icons 180 px (apple-touch-icon), 192/512 + maskable 512 generated from the same art; `img_walking_steps.png` → WebP.
- **Icons:** one inline SVG sprite (≈30 icons from Material Symbols used in Android) instead of an icon font.
- **RTL:** `<html lang="fa" dir="rtl">`; CSS logical properties everywhere; `unicode-bidi: isolate` for mixed Latin/digits (port of `bidiIsolate()`); Persian digits via the ported formatter.
- **Name:** launcher/PWA `name` and `short_name` = **`Bejonb`**, in-app brand stays «بجنب». `start_url: /today`, `display: standalone`, `theme_color` follows the active mode.

---

## 6. Motion & gesture architecture

This is the core quality requirement; every UI task below must obey it.

### 6.1 Tokens

| Token | Value | Use |
|---|---|---|
| `--dur-1` | 120 ms | press, chip, tiny state |
| `--dur-2` | 180 ms | snackbar, toggle |
| `--dur-3` | 260 ms | sheet in/out |
| `--dur-4` | 420 ms | screen-level |
| spring **snappy** | stiffness 520, damping ratio 0.85 | tabs, mini bar, small snaps |
| spring **standard** | 380, 0.85 | week↔month, shared-element |
| spring **gentle** | 280, 0.9 | heroes, sheets |
| spring **playful** | 600, 0.65 | floor-complete celebration only |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | fallback for non-linear-capable browsers |

Springs are converted once (`springToLinear()`) into CSS `linear(...)` easings for WAAPI/CSS transitions, so spring motion is compositor-driven. JS-driven drags use the same `springStep()` integrator.

### 6.2 Hard rules

1. **Only `transform` and `opacity` may be animated**; never `top/left/width/height/filter/box-shadow` per frame. Exceptions: one container height var on the week↔month block, isolated with `contain: layout paint`, and the SVG `stroke-dashoffset` ring (paint-only).
2. **JS-driven gestures never write Svelte runes per frame.** Pointer handlers write `element.style.transform` directly inside one `requestAnimationFrame` loop; store updates happen only on commit (release).
3. **Native scroll for everything scrollable** (vertical lists, horizontal pager): Safari's momentum is better than any JS emulation. `-webkit-overflow-scrolling: touch`.
4. **`touch-action` is explicit** on every gesture surface. `pan-y` for swipe rows, `none` for the clock dial and the week↔month handle region, `pan-x` for the pager.
5. **`will-change: transform` only while gesturing** (added on pointerdown, removed on settle).
6. **Interruption-safe:** a new pointerdown cancels the previous spring; settle state is the single source of truth.
7. **Reduce motion:** if `prefers-reduced-motion: reduce` or `calmMotion`, spring duration collapses to ~1 ms, only opacity fades ≤ 120 ms remain, the celebration burst and glow drift are off. Toggleable at runtime without reload.
8. **No `backdrop-filter` except the single dock layer** (one blur is affordable; dozens are not). Fallback to solid `surfaceContainer`.
9. **No layout thrash:** measure once per gesture (rect cached), never read layout in the rAF loop.
10. **Hover effects only inside `@media (hover: hover)`.**

### 6.3 Gesture catalogue (must all be delivered)

| Surface | Mechanism | Commit rule |
|---|---|---|
| Tab pager | native horizontal scroll + `scroll-snap-type: x mandatory`, `IntersectionObserver` updates active tab | snap; dock click uses native `scrollTo({behavior:'smooth'})` |
| Dock show/hide | scroll-direction detector with 14 px hysteresis (Android parity) | direction change |
| Swipe row (task / plan row / review row) | pointerdown, horizontal drag 0.9×, rubber-band past threshold, translate3d | open at 88 px or velocity > 0.35 px/ms; snap keep/open |
| Week strip ↔ month | vertical drag on the strip, `p` 0..1, two layers crossfade + translate, container height var; 40 % or velocity decides | snap 0 / 1; month grid becomes interactive only at rest |
| Bottom sheet | drag from handle/header; translateY tracks pointer; backdrop opacity = progress | dismiss if dragged > 35 % or velocity > 0.5 px/ms; snap points 0 / 0.5 / 1 |
| Long-press multi-select (Plan) | 450 ms hold, 8 px slop; pointercancel/scroll aborts | enters selection mode; haptic no-op on iOS |
| Clock dial picker | angular drag around the dial; snapped minute; pointer capture | emits HH:mm; accessible `<input type="time">`-like typed fallback |
| Duration slider | native `<input type=range>` (1–360) + value bubble | live value |
| Jalali date picker | month grid tap; swipe months optional | emits ISO date |
| Focus ring | 1 s linear `stroke-dashoffset` transition, re-synced on second boundary; text updates 1 Hz | — |
| Rolling digit counters | digit column `translateY` WAAPI | value change |
| Press scale | pointerdown → scale 0.94; release → spring back | `:active` would also work, but pointer-driven for parity with `springClick` |
| Reveal stagger | CSS only, first paint, ≤ 8 items, 45 ms stagger (Android parity) | — |
| Shared element: mini-bar ↔ focus screen | FLIP via WAAPI; View Transitions API used when available (Safari 18+) | route change |
| Floor-complete celebration | one-shot scale/burst on the blob, playful spring; disabled in reduce-motion | state transition only |

### 6.4 Performance budgets (enforced in CI)

| Budget | Limit |
|---|---|
| Initial JS, gzipped (shell + Today) | ≤ 55 KB |
| Any lazy route chunk | ≤ 20 KB gzip; none > 30 KB |
| Initial CSS | ≤ 15 KB gzip |
| Fonts (preloaded) | ≤ 95 KB woff2 |
| Total first transfer, compressed | ≤ 200 KB |
| Audio | never imported by JS; fetched on first play; ambience lazy-cached (~80 KB each) |
| Long tasks during gestures | none > 50 ms |
| Lighthouse mobile score (performance / a11y / best-practices / PWA) | ≥ 90 / 100 / 100 / installable |
| Headroom | `size-limit` fails CI on any budget breach |

Measured with: Lighthouse CI against the Cloudflare preview on mobile emulation; Playwright trace for long tasks; macOS Safari Web Inspector Timelines each milestone and physical iPhone gesture traces at M9 RC.

### 6.5 Loading strategy

- Static HTML with critical inline CSS (Vite + small inline step); no SSR, no hydration.
- `rel=preload` the single woff2 (`crossorigin`), `modulepreload` the Today chunk.
- Today route is in the entry chunk (first meaningful screen); Calendar/Plan/Analytics/Sheets/Focus are dynamic `import()`s. Parsing is tiny because only Svelte-compiled components ship.
- Domain engines are tree-shaken per route (e.g. NLP parser only in the editor chunk).
- Icons as an SVG sprite in the HTML/inline component; no icon font; no icon library dependency.
- Service worker precaches the shell **after** first render (no first-load SW cost); audio/images cached lazily.
- No web fonts beyond Estedad; no third-party scripts, analytics, or embeds.

---

## 7. Data model & storage

### 7.1 Storage shape

- Database **`bejonb`** (IndexedDB, v1).
  - `kv` store: active snapshot under `state` or `demo_state`, with separate device-only `device` and `ai_config` records. The portable document follows Android’s **`UniversalBackupSnapshot`** (schema v3): `subjects`, `studyPlans`, `studyItems`, `itemCompletions`, `goalEvents`, `dayOverrides`, `studySessions`, `errorCards`, `mockResults`, `preferences`. Keys are the same map keys Android uses (`"itemId|occurrenceDate"` for completions).
  - `attachments` store: `{name, blob}` for review photos (separate, not in JSON export — same as Android backup v3).
- **Why one document:** the data volume is small (hundreds of tasks, thousands of sessions, < 1 MB for years of use), one atomic put per mutation, backup = serialize the doc, no schema tooling. *Shortcut: single snapshot; split into per-entity stores when the doc exceeds 2 MB or a write takes > 20 ms (expected not before many tens of thousands of sessions).*
- Writes: repository mutators update the in-memory state synchronously, mark dirty, and flush to IndexedDB debounced (150 ms) through a serialized promise chain; force-flush on `visibilitychange → hidden` and `pagehide`.
- Boot: read doc once before first paint of the app shell (skeleton ≤ 1 frame is fine); no network.
- Dates are **local calendar strings** `YYYY-MM-DD` via `todayIso()` helpers (never `toISOString().slice(0,10)`); timestamps are epoch ms.
- Soft delete via `deletedAt` + LWW `updatedAt`, identical to Android.
- IDs: same prefixes as Android (`item-<uuid>`, `rev-<uuid>`, `grp-<uuid>`, `ai-…`, `focus_<sessionId>…`); `crypto.randomUUID()`.
- `navigator.storage.persist()` requested after first successful write; install guidance explains iOS 7-day eviction of non-installed sites.
- **No multi-tab locking in v1**; document that two open tabs last-write-wins. (Revisit if needed.)

### 7.2 Domain port list (pure TS, no DOM)

| TS module | Ported from |
|---|---|
| `domain/date/jalali.ts` | `JalaliDate.kt` (same algorithm, `JalaliDate` value type) |
| `domain/date/hijri.ts`, `gregorian.ts` | `HijriCalendar.kt`, `GregorianPersianFormatter` |
| `domain/date/occasions.ts`, `holidays.ts` | `CalendarOccasions.kt`, `IranianHolidays.kt` |
| `domain/model.ts` | `UniversalModels.kt`, `UserModels.kt`, `PlanModels.kt`, `AppError.kt` |
| `domain/engine/recurrence.ts` | `RecurrenceEngine.kt` (incl. scopes, skip) |
| `domain/engine/universalPlan.ts` | `UniversalPlanEngine.kt` |
| `domain/engine/nextAction.ts` | `NextActionSelector.kt` |
| `domain/engine/backlog.ts` | `SmartBacklogPlanner.distributeUniversal` |
| `domain/engine/sm2.ts` | `Sm2Scheduler.kt` |
| `domain/engine/weeklyInsight.ts`, `studyRhythm.ts` | same-named Kotlin objects |
| `domain/engine/merge.ts` | `StateMergeEngine.kt` (LWW) |
| `domain/engine/focusTimer.ts` | new web timer math (deadline based) + `FocusSessionRecovery` id rules |
| `domain/text/nlp.ts` | `PersianTaskNlpParser.kt` (727 lines; the largest port) |
| `domain/text/bidi.ts`, `digits.ts`, `duration.ts` | `BidiText.kt`, `DurationFormatting.kt` |
| `domain/story.ts` | `StudyStoryGenerator.kt` (canvas renderer instead of Compose) |

`DailyPlanEngine.kt`, `UsageEventReducer.kt` and `DistractionTracker` are **not ported** — they serve the legacy plan format and Android usage stats that the public web app never uses.

### 7.3 Repository contract

```ts
interface Repository {
  // reads (state lives in an $state rune; getters are synchronous)
  subjects(): Subject[]; items(): StudyItem[]; completions(): CompletionMap;
  goalEvents(): GoalEvent[]; activePlan(): StudyPlan | null;
  dayOverrides(): Record<string, DayOverride>; sessions(): StudySession[];
  errorCards(): ErrorCard[]; mocks(): MockResult[];
  preferences(): BackupPreferences;
  updatePreference(change: PreferenceChange): Promise<void>; // §4.1, active snapshot only
  // record mutations (async: mutate + persist + flush; bump updatedAt)
  saveItem(i: StudyItem): Promise<void>; deleteItem(id: string): Promise<void>;
  toggleCompletion(itemId: string, occurrenceKey: string, completed: boolean, addedMinutes?: number): Promise<void>;
  moveItem(id: string, targetDate: string | null): Promise<void>;
  saveSubject(s: Subject): Promise<void>; saveGoal(g: GoalEvent): Promise<void>;
  updateDayCap(localDate: string, cap: number): Promise<void>;
  logSession(session: StudySession): Promise<void>;
  saveErrorCard(c: ErrorCard): Promise<void>; reviewErrorCard(c: ErrorCard, r: ReviewRating): Promise<void>;
  saveMockResult(m: MockResult): Promise<void>;
  exportBackup(): Promise<Blob>; importBackup(file: File, mode: 'merge' | 'replace'): Promise<BackupStats>;
  setDemoMode(enabled: boolean): Promise<void>;
}
```

Port legs mirror `BejonbRepository.kt` one-to-one (upsert sets `createdAt/updatedAt`, `isPrimaryCountdown` uniqueness, `toggleItemCompletion` also flips `StudyItem.status`, `logStudySession` adds `actualMinutes` to the completion's occurrence).

### 7.4 Backup compatibility (important)

Export/import uses exactly the Kotlin serialization JSON shape, so a JSON exported by the Android app (تنظیمات → داده‌ها و حریم خصوصی → تهیه نسخه پشتیبان) imports here and vice versa. Rules:

- `TaskPriority` serializes as `"P1"…"P4"`; `StudyItem.recurrence` is `RecurrenceRule | null`; `itemCompletions` keys are `"<itemId>|<occurrenceDate>"`; `itemCompletions[].occurrenceDate` is `"ONCE"` for one-off items.
- Import: accept `schemaVersion` 1–3, `ignoreUnknownKeys`, inclusive 16 MiB UTF-8 guard, same error messages as Android (`"فایل پشتیبان خالیه."`, `"نسخه فایل پشتیبان (n) پشتیبانی نمی‌شه."`).
- `preferences` maps to the web settings subset (darkMode, oledBlack, calmMotion, accentPreset, soundEffectsEnabled, ambientNoiseMode, finishBellStyle, floorShieldDefault, reminderEnabled, enabledOccasionCategories, reviewBoxEnabled, fabOnRight, dailyFocusGoalMinutes). Preserve `dynamicColor`, `reminderHour` and `reminderMinute` through edits and re-export without Web controls or scheduling. `UniversalPreferences` aliases `BackupPreferences`. See the [complete key map](../plans/2026-12-23-bejonb-web-implementation-plan.md#preference-and-backup-contract).
- Keep v3. A null/absent preferences block preserves local values in merge and replace. A present block uses Kotlin wire defaults (lavender and empty categories) for omitted legacy fields. Empty incoming categories retain local choices. First run uses bejonb and all four. New `dailyFocusGoalMinutes` is a nullable optional wire integer. Absent/null keeps local, 0 clears, 1–720 sets the daily target. Export an integer. Older readers can drop it. Sum live positive session minutes once per ID on today’s stored local date.
- Web restore atomically commits records and effective preferences. Android applies DataStore preferences after Room and reports partial failure. Android public UI offers merge only. Web requires explicit merge or replace confirmation.
- Preview + confirm shows counts exactly like `SettingsScreen` (tasks, groups, focus sessions, review cards).
- Legacy v1/v2 snapshots load with defaults for missing fields.

---

## 8. PWA, offline, updates, iOS specifics

- **Manifest:** `name: "Bejonb"`, `short_name: "Bejonb"`, `description` Persian, `lang: fa`, `dir: rtl`, `display: standalone`, `orientation: portrait`, `theme_color`/`background_color` from tokens, `icons` 180/192/512 + maskable, `start_url:"/today"`, `scope:"/"`, `shortcuts` → `/today` ("امروز") and Plan review. `id:"/"`.
- **iOS meta:** `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style: black-translucent`, `apple-touch-icon`, `viewport-fit=cover`, `color-scheme` media metas, `format-detection telephone=no`.
- **Install:** iOS has no `beforeinstallprompt`. Provide a first-run "Add to Home Screen" hint (Share → Add to Home Screen) shown once, and a persistent Settings row.
- **Service worker:** precache the hashed app shell + static icons + font on first idle; `navigateFallback: "/index.html"`. Audio cached on first fetch (runtime cache, cache-first). Update flow: `onNeedRefresh` → snackbar «نسخه جدید آماده‌ست» with reload action.
- **Offline:** all features except AI calls and update check work with no network.
- **Focus timer in the background:** iOS suspends JS in background tabs. The timer stores `endsAt` (epoch ms) whenever running, and paused stores `remainingMs`; every UI tick computes `remaining = endsAt - Date.now()`; on reload/return/recovery, recompute from the anchor. Completion is logged **once** with deterministic id (`focus_<sid>`, Pomodoro `focus_<sid>_r<round>_<PHASE>`). Timer ends while suspended → on next foreground show the normal completion dialog and log with the planned end time. Wake Lock (`navigator.wakeLock.request('screen')`) while focus is open (16.4+); re-acquire on `visibilitychange`. Offer notifications on first start. Request permission only on an explicit opt-in tap. Deliver while the document is live and cover missed completion with the return dialog. MediaSession metadata shows title + countdown state for the lock screen. Audio: first user gesture unlocks; `<audio loop preload=none>` for ambience, separate elements for chimes; prefetch only after tapping a sound control.
- **Screen lock/status bar** colour via `<meta name=theme-color>` updated on theme change (supported in standalone Safari).
- **iOS storage eviction:** request persistence; backup is the escape hatch; install hint repeated in Settings.

---

## 9. Testing & verification

- **Unit (Vitest, node):** port all 69 `:core:domain` tests that concern ported modules (Jalali/Hijri/occasions, recurrence + scopes, NLP 15 tests, SM-2, next action, backlog, weekly insight, rhythm, merge experience, backup schema). Add tests for the new timer math, spring math, and the storage layer (fake-indexeddb).
- **E2E (Playwright WebKit, iPhone 15 profile):** onboarding → add task via NLP → today list shows it → complete → undo → swipe → week/month expand → create recurring task → plan batch select/move/undo → calendar day add → focus timer start/pause/finish (fake clock) → backup export/import round-trip → review session → theme switch → offline reload.
- **Accessibility:** `@axe-core/playwright` on the 4 tabs and open sheets; keyboard-only run; VoiceOver checklist for gestures (every swipe action has a button alternative).
- **Performance:** Lighthouse CI on preview; `size-limit` budgets in CI; Playwright trace assert no long tasks > 50 ms; verify touch feel, rubber-banding and keyboard jumps on hardware at M9 RC.
- **Milestone gate:** use the [M1 Mac checks](../plans/2026-12-23-bejonb-web-implementation-plan.md#milestone-qa) on each Cloudflare Pages preview and the matching WebKit build.
- **Release gate:** run [one physical iPhone pass at M9 RC](../../qa/M9.md). Emulation cannot pass device checks. Pending hardware checks never block earlier milestones.
- **Definition of Done per task:** unit test red→green → E2E (where UI) → `pnpm check` (svelte-check) → `pnpm test` → `pnpm build` + `pnpm size` → commit.

---

## 10. Risks & mitigations

| Risk | Mitigation |
|---|---|
| iOS suspends/kills background tab → timer drift or missed completion | deadline anchor + deterministic log id + recompute on foreground/reload (§8) |
| iOS evicts IndexedDB for non-installed sites (ITP 7-day cap) | request persistence, install guidance, prominent backup |
| Gesture conflicts pager ↔ swipe row ↔ browser edge-swipe | `touch-action` per surface; pager uses native scroll; automated WebKit gesture tests |
| Safari keyboard / 100vh bugs | `dvh`, `visualViewport` in sheets, simulated in WebKit and tested on iOS at M9 RC |
| Bundle creep (Svelte + domain + icons) | route-level imports, one font, SVG sprite, `size-limit` in CI |
| Font 2.2 MB / FOUT | subset variable font, preload, `size-adjust`, `swap` |
| AI CORS / key in browser | zero-key path is the default; BYOK documented best-effort; never sync the key |
| Hidden scope (the Android UI is 31 k lines) | milestone plan below; each milestone is shippable; port only `public` behavior |
| Safari version differences | baseline 17.4; feature-detect `linear()`, View Transitions, Wake Lock, `navigator.share` files |

---

## 11. Decisions (confirmed 2026-12-23)

1. **Stack:** Svelte 5 + Vite 7 + TypeScript strict static PWA with the custom motion kernel — chosen over React/Next and Compose Multiplatform (comparison in §2). Future desktop shell: Tauri 2.
2. **Repo/host:** one existing repo `theParsosa/Bejonb` (Android in `apps/android/`, web in `apps/web/`, future desktop in `apps/desktop/`); hosted on Cloudflare Pages (`bejonb.pages.dev`), free tier with per-branch preview deployments.
3. **Drop list** in §3 is accepted — especially widgets, quick tile, usage-stats distraction, device-calendar read, background reminders, cloud sync/Medofast, dynamic colour.
4. **iOS baseline 17.4+** installed PWA; launcher name **`Bejonb`** (in-app brand «بجنب» unchanged).
5. Web app stays **local-only** (no backend/accounts) for v1. Future features the learner wants later — profiles, racing and work-together collaboration — are explicitly out of scope for v1 and must not dictate v1 architecture beyond keeping the domain/state boundaries clean.
