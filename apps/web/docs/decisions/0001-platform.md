# 0001 — Platform, repository and hosting decisions

- **Date:** 2026-12-23
- **Status:** confirmed by the product owner
- **Scope:** Bejonb Web v1; also reserves the shape for the future Windows/macOS desktop apps
- **Authority:** `docs/superpowers/specs/2026-12-23-bejonb-web-design.md` §2 and §11, and `docs/superpowers/plans/2026-12-23-bejonb-web-implementation-plan.md` Task 0.0

## Decisions

| # | Question | Decision |
|---|---|---|
| 1 | Web stack | **Svelte 5 (runes) + Vite 7 + TypeScript strict static PWA** with the custom spring/drag motion kernel and `vite-plugin-pwa`/Workbox. Future desktop shell: **Tauri 2**. |
| 2 | Repository | **One monorepo:** `theParsosa/Bejonb`. Existing Android modules stay at the repo root. This web app lives in `bejonb-web/` (the project root for all web plan paths); `bejonb-desktop/` is reserved for the future Windows/macOS Tauri shell. |
| 3 | Hosting | **Cloudflare Pages**, static `dist/` output with `_redirects` SPA fallback and `_headers`; free tier with per-branch preview deployments. |
| 4 | Drop list | The §3 feature drop list is **accepted**: widgets, quick tile, usage-stats distraction tracking, device-calendar read, background reminders/alarms, cloud sync, Medofast score, dynamic colour. Each is documented in the spec; they must be absent as behavior, not silently missing buttons. |
| 5 | iOS baseline and name | **iOS/iPadOS Safari 17.4+** as the installed-PWA baseline (graceful degradation down to 16.4 where practical). Launcher/PWA `name` and `short_name`: **`Bejonb`**. In-app brand remains «بجنب». |
| 6 | Product scope for v1 | **Local-only:** no backend, accounts, cloud sync or analytics. Profiles, racing and work-together collaboration are explicitly deferred to future versions; v1 must not require them, while its pure domain/state boundaries must not block adding them later. |

## Stack comparison (why this is the closest practical match to the Android app)

The Android app (`PulseAndroidAlpha` @ `main` / `2b6c62a`, public flavor) is Kotlin + Jetpack Compose + Material 3 Expressive with a substantial custom design system. The web target must stay iPhone-first (installed PWA), fast and visual-faithful, while the repository also has to host future desktop apps.

| Candidate | Fidelity to Android | iPhone web speed / size / accessibility | Verdict |
|---|---|---|---|
| **Svelte 5 + Vite + TS PWA, custom motion kernel** | Highest practical fidelity: port `Theme.kt` tokens, Persian copy, domain engines and test fixtures 1:1; reproduce each Compose component and gesture with DOM/CSS + a small compositor-friendly motion kernel. | Meets the spec budgets: ~10 KB runtime, no VDOM, route-level lazy chunks, transform/opacity-only animation, real DOM accessibility, native iOS scrolling. Works in the 17.4 baseline and offline. | **Chosen** |
| Compose Multiplatform / KMP UI | Closest on paper because it shares Kotlin/Compose, but the Android UI is tied to Android APIs and would not drop in unchanged. | Web target runs through Canvas/Wasm: needs WasmGC (outside iOS 17.4), far above the ≤200 KB first-load budget, no DOM accessibility tree, unproven 120 Hz gesture behavior on iPhone Safari. | Rejected for the web target; Tauri 2 is the future desktop shell instead. |
| React / Next.js | No meaningful fidelity advantage; still a hand port. | 45 KB+ runtime and re-render/hydration cost for an offline single-user app; more weight against the load budgets. | Rejected |
| Kotlin/JS | Reuses syntax, not the Compose UI; toolchain and bundle-size risk. | Large bundles; no reusable Android UI code. | Rejected |
| Vanilla TS | Fine for a tiny page, not for ~40 components/gestures. | Hand-written DOM diffing would cost more code than Svelte's runtime. | Rejected |

**Consequences of the choice:** Android serves as the behavioral and visual oracle; its values, tokens and fixtures are copied into `bejonb-web/design/upstream/` and `tests/fixtures/android/` with pinned blob hashes. The web build never reads the Android checkout. Future Windows/macOS apps arrive as a thin Tauri 2 shell over the same production web build, inside the same repository, with no UI fork.

## Repository and hosting shape

```text
theParsosa/Bejonb/                  # monorepo root (existing Android repo)
├── app/ core/ ...                   # existing Android modules, untouched
├── bejonb-web/                      # this project (all web plan paths relative to here)
│   ├── docs/superpowers/...         # spec + plan
│   ├── docs/decisions/              # this record
│   ├── src/ tests/ public/ ...      # Svelte PWA
└── bejonb-desktop/                  # future Tauri 2 shell (Windows/macOS), not part of v1
```

Cloudflare Pages builds `bejonb-web/` (`pnpm build` → `dist/`) and serves the SPA fallback; the Android release workflow at the repo root stays unchanged. No production API keys live in the repository or in CI.

## Out of scope for v1 (explicitly future)

- Profiles / multi-profile switching
- Racing (friend/competition features)
- Work-together / shared study rooms
- Sync/accounts/backend of any kind

v1 keeps its domain and state boundaries clean so these can be added in later versions without re-architecting the storage or UI.
