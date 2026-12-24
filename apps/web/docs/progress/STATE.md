# Bejonb Web — Live State (cross-model / cross-harness handoff)

> Any agent resuming the project: read `AGENTS.md`, this file, then the plan's first unchecked box.
> Keep this file current at every task boundary and before ending a turn.

- **Updated:** 2026-12-24 (Asia/Tehran)
- **Current milestone:** M0 — Delivery rails and interaction foundation
- **Current task:** Task 0.4 local work complete and committed; external M0 gate pending (Cloudflare Pages preview deploy, physical iPhone checklist, Lighthouse). Next implementation task: Task 1.1.
- **Branch:** `exp/codex-monorepo` in the Bejonb repository. Run `git log --oneline -3` for the latest commit.

## Locked decisions

See `docs/decisions/0001-platform.md`: Svelte 5 + Vite 7 + TypeScript strict static PWA, custom motion kernel; monorepo `theParsosa/Bejonb` with web in `apps/web/`, future desktop shell `apps/desktop/` (Tauri 2); Cloudflare Pages; drop list accepted; iOS Safari 17.4+ installed baseline; launcher name `Bejonb`; v1 local-only (profiles/racing/work-together deferred).

## Progress log (newest first)

| Date | Task | Result / evidence |
|---|---|---|
| 2026-12-24 | Monorepo move | Moved the web PWA to `apps/web/` and CI to the repository root. From `apps/web/`, `pnpm check` reported 0 errors and 0 warnings, and `pnpm test` passed all 58 tests. |
| 2026-12-23 | Task 0.4 | Installable offline PWA shell. `src/lib/services/manifest.ts` (Bejonb name/short_name, fa/rtl, standalone/portrait, start_url `/today`, scope `/`, tokens theme `#0f121a` / background `#fbf8f7`, icons 180/192/512/maskable, shortcuts امروز `/today` + مرور برنامه `/plan`); iOS `<head>` metas in `index.html`; `VitePWA` 2.0.0 with `registerType: 'prompt'`, `injectRegister: false`, `navigateFallback: '/index.html'`, `skipWaiting: false`, `clientsClaim: true`, 13 unique precached shell entries, runtime CacheFirst only for future `/audio/` + `/images/`; `src/lib/services/pwa.ts` (`updateReady` writable, `registerServiceWorker` after load via `requestIdleCallback` fallback `setTimeout`, `activateUpdate` only on explicit call) wired in `src/main.ts`; `public/_redirects` (`/* /index.html 200`), `public/_headers` (self-only CSP/security headers, `sw.js` no-cache); `.size-limit.json` initial JS 55 KB / lazy chunk 20 KB / CSS 15 KB + `scripts/check-budgets.mjs` (first transfer ≤200 KB, lazy ceiling 30 KB) wired into `pnpm size`; `tests/e2e/{install,offline}.spec.ts`, `tests/unit/{pwa-config,pwa-service,audio-budget}.test.ts`, `docs/qa/M0.md`, `.github/workflows/lighthouse.yml`. Evidence: `pnpm check` 0/0; `pnpm test` 9 files / 58 tests; `pnpm build` OK (JS 51.83 kB / gzip 20.93 kB, CSS 17.40 kB / gzip 3.66 kB, workbox-window chunk 5.75 kB / gzip 2.36 kB; sw.js 13 precache entries 171.78 KiB); `pnpm size` initial JS 18.84 kB brotlied, lazy chunk 2.09 kB, CSS 2.77 kB, first transfer 92.43 KB; `pnpm test:e2e` 6 passed on `webkit-iphone` (offline reload + `/analytics` fallback 200). **External gates not run: Cloudflare preview deploy, physical iPhone checklist, Lighthouse mobile — rows in `docs/qa/M0.md` remain pending/not run.** |
| 2026-12-23 | Task 0.3 | Compositor-first motion kernel: `src/lib/motion/{spring.ts,motion-tokens.ts,waapi.ts,drag.ts}` (`springStep` semi-implicit Euler, fixed substeps ≤ 8 ms, frame clamp 64 ms, settle 0.001/0.01; `springToLinear` 40 monotonic `linear()` stops; `springDurationMs`; `springs` tokens; `rubberBand`; `shouldOpen`; `SPRING_FALLBACK_EASE`; `supportsLinearEasing`/`springEasing`; `play` catches `AbortError`; `reducedMotion()` reads media query + `setCalmMotion` at call time; `trackDrag` caches start, `will-change`, capture release, second primary `pointerdown` aborts prior gesture, teardown cancels). `Pressable.svelte` (scale 0.94 inline press, snappy WAAPI release, hover gated by `@media (hover: hover)`, no state writes on pointer events). Fixed plan/test CSS `linear()` regex from invalid `linear(0 0 ` to WebKit-verified `linear(0 0%, `. Demo button mounted in `src/App.svelte`. Evidence: `pnpm check` 0 errors/0 warnings; `pnpm test` 6 files / 41 tests passed; `pnpm build` OK (JS 48.78 kB / gzip 19.58 kB, CSS 17.40 kB / gzip 3.66 kB); `pnpm size` shell JS 17.66 kB brotlied (<55 kB), shell CSS 2.77 kB brotlied (<15 kB); `pnpm test:e2e` 2 passed on `webkit-iphone` (smoke + pressable; reduced-motion release transform `none` immediately). |
| 2026-12-23 | Task 0.2 | Theme extracted mechanically from `design/upstream/Theme.kt` (blob `fe93e634…`, 8 presets × 2 schemes × 24 roles, `surfaceContainerLowest` explicit for pulse / aliased to `var(--md-surface)` for 7 other palettes); `src/lib/theme/tokens.generated.{css,json}`, `tokens.ts#applyTheme` (OLED dark overrides only), `theme-contract.ts`; Estedad VF subset `public/fonts/estedad-variable-subset.woff2` = **67,412 bytes** (≤ 95 KB); `@font-face` with metric fallback (`size-adjust: 97%`) + single preload; icons/brand WebPs generated via sharp; `Icon.svelte` inline sprite with 32 original stroke icons; RTL shell with wordmark and walking-step mask. Evidence: `pnpm test` 4 files / 17 tests passed; `pnpm check` 0 errors/0 warnings; `pnpm build` ok (JS 40.11 kB, CSS 16.53 kB); `pnpm size` shell JS 14.55 kB brotlied / CSS 2.54 kB brotlied; `pnpm test:e2e` 1 passed (webkit-iphone). |
| 2026-12-23 | Task 0.1 | Strict Svelte/Vite skeleton + gates. Evidence: `pnpm check` 0/0; `pnpm test` 1/1; `pnpm build` ok; `pnpm size` JS 9.65 kB brotlied, CSS 115 B; `pnpm test:e2e` 1 passed on WebKit; CI workflow added. |
| 2026-12-23 | Task 0.0 | `docs/decisions/0001-platform.md` written; decisions confirmed by product owner. Plan header/§2/§11 updated. |

## Next action (exact)

Task 0.4's local implementation is committed (`feat: add installable offline PWA shell`). Box 5 of Task 0.4 remains unchecked because its external gate cannot run in this environment:
1. **Cloudflare Pages preview:** create/connect project, root directory `apps/web`, build command `pnpm build`, output `dist`, deploy the task 0.4 commit, record the preview URL in `docs/qa/M0.md`.
2. **Physical iPhone checklist** in `docs/qa/M0.md` (Share → Add to Home Screen, launch from icon, airplane-mode relaunch, safe areas, 200% text, Timeline recording) with date, build SHA, iPhone/iOS version and pass/fail per row; run Lighthouse mobile and attach the report link.
3. Only after that gate, or if the product owner explicitly defers it, proceed to **Task 1.1 — Define canonical data, defaults and wire names** (plan after Task 0.4; read the whole task first, write failing `tests/unit/model-defaults.test.ts`, port pure types/constructors from pinned Android models, run checks, commit).

## Verification status (latest run)

- `pnpm check` → 0 errors, 0 warnings.
- `pnpm test` → 9 files, 58 tests passed.
- `pnpm build` → success (`dist/index.html` 1.09 kB, CSS 17.40 kB / gzip 3.66 kB, entry JS 51.83 kB / gzip 20.93 kB, workbox-window chunk 5.75 kB / gzip 2.36 kB, `manifest.webmanifest` 1.13 kB, `sw.js` + `workbox-835c8c05.js`, 13 unique precache entries 171.78 KiB).
- `pnpm size` → initial shell JS 18.84 kB brotlied (<55 kB), lazy chunk 2.09 kB brotlied (<20 kB), initial CSS 2.77 kB brotlied (<15 kB), first transfer 92.43 KB (<200 KB), lazy ceiling 30 KB pass.
- `pnpm test:e2e` → 6 passed (`webkit-iphone`: smoke, pressable, manifest/icons/SW scope, offline reload `/today`, offline `/analytics` fallback 200).

## Environment

- Node `v22.23.1`, npm `10.9.8`, pnpm `10.34.10` (at `~/.local/bin`; `export PATH="$HOME/.local/bin:$PATH"` in new shells).
- Dev deps: existing + `@types/node`, `sharp`, `vite-plugin-pwa` 2.0.0, `workbox-window` 7.4.1 (direct peer for the virtual register module, added in Task 0.4). `tsconfig.json` has `resolveJsonModule: true` and `types: ["vite/client", "node"]`; `src/vite-env.d.ts` declares `*.svelte`.
- Playwright WebKit installed (`~/Library/Caches/ms-playwright/webkit-2413`). Web CI lives at `../../.github/workflows/web-ci.yml` and has not run on GitHub from the new location.
- Reproducible asset scripts (all run from project root):
  - `node scripts/extract-theme.mjs` regenerates `src/lib/theme/tokens.generated.{css,json}` from `design/upstream/Theme.kt`.
  - `scripts/subset-font.sh [pyftsubset]` regenerates the Estedad subset; `fonttools` + `brotli` are NOT installed globally — a temp venv exists at `/private/var/folders/v4/x_005k0s2z741jq2nwmjnxf00000gn/T/opencode/fontenv` (`bin/pyftsubset`), or recreate with `python3 -m venv ... && pip install fonttools brotli`.
  - `node scripts/generate-assets.mjs` regenerates icons + walking-steps WebP via `sharp`.
- Upstream copies: `design/upstream/Theme.kt`, `design/upstream/estedad_vf.ttf`, `docs/brand/{bejonb_logo_color.png,img_walking_steps.png}` with hashes/blobs in `design/upstream/MANIFEST.json` (Android oracle `../android`; upstream copies pinned to `2b6c62a`).
- Web project root: `apps/web/` from the monorepo root.

## Open questions/blockers

- No new blockers from the monorepo move. The external M0 gates remain pending.
