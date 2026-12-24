# Bejonb Web — Live State (cross-model / cross-harness handoff)

> Any agent resuming the project: read `AGENTS.md`, this file, then the plan's first unchecked box.
> Keep this file current at every task boundary and before ending a turn.

- **Updated:** 2026-12-24 (Asia/Tehran)
- **Current milestone:** M1 — local work complete. Deployed-preview and physical-iPhone acceptance pending.
- **Current task:** Task 1.6 local implementation complete. Task 2.1 is the next implementation task after the M1 acceptance gate is resolved or explicitly deferred.
- **Branch:** `exp/codex-monorepo` in the Bejonb repository. Run `git log --oneline -3` for the latest commit.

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

## Progress log (newest first)

| Date | Task | Result / evidence |
|---|---|---|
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

The next release gate is the deployed-preview and physical-iPhone run in `docs/qa/M1.md`. Once accepted or explicitly deferred, resume **Task 2.1 — Port the Persian task parser with its Android examples**. Read Task 2.1 in full, pin the parser and test sources, map the 15 Android tests and 28 inputs, then run `pnpm test tests/unit/nlp.test.ts` from `apps/web/` for the first red step.

**External M0 gates explicitly deferred by the product owner.** Task 0.4’s local implementation is in the monorepo baseline (`244da78`). Cloudflare Pages preview deployment, the physical iPhone checklist and Lighthouse mobile remain pending in `docs/qa/M0.md`; M0 acceptance remains open.

## Verification status (latest run)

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

- M0 Cloudflare preview, physical iPhone acceptance and Lighthouse remain explicitly deferred. M1 has no deployed preview configured and its physical acceptance is pending. WebKit emulation verified the keyboard inset and text scaling. Device checks still cover physical touch, VoiceOver and the home indicator.
- The design spec has no §5.3 text table. Task 1.6 used the pinned Android Today copy and scope decisions recorded in the plan.
