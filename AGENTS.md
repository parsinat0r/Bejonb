# AGENTS.md — Bejonb (بجنب) Codex & Agent Guide

> **Bejonb (بجنب)** — formerly **Bejonb** — is a Persian-first, offline-first, Material 3 Expressive Android daily planner, focus timer, and tri-calendar app (`Kotlin`, `Jetpack Compose`, `Room`, `Koin`, `MVI`).

- **Repository:** `https://github.com/parsinat0r/Bejonb` (renamed from `BejonbApp`)
- **Current baseline:** `main` @ `2b6c62a` (`v1.0.0-rc.2`, `versionCode = 10002`)
- **Note:** Internal `applicationId` is intentionally kept as `com.bejonb.app` to preserve existing installs and signing keystore.

---

## 1. Git Safety & Branching Rules (CRITICAL)
- **NEVER commit or push directly to `main` or `release`.**
  - Pushing to `release` (or pushing release tags) triggers GitHub Actions to build and publish a public APK release.
- Always work on a feature branch such as `exp/<topic>` (e.g., `exp/codex-work`).
- Before starting any new major task, inspect `git status`. Do NOT discard or revert unrelated user modifications.

---

## 2. Build Flavor & Verification Rules
Run the commands below from `apps/android/`.
- Work **ONLY on the `public` flavor** (`com.bejonb.app`).
- **DO NOT modify** `signingConfigs`, `applicationId`, `versionCode`, `versionName`, or `.github/workflows/release.yml` unless explicitly asked.
- Never run `:app:testPublicDebugUnitTest` and `:app:assemblePublicPreview` in the same `./gradlew` command (parallel KSP tasks race on `app/schemas/`). Run them sequentially (`&&`).
- Mandatory verification before claiming any change is complete:
  ```bash
  ! rg -n "Color\(0x" app/src/main/kotlin/com/bejonb/feature/
  ./gradlew :core:domain:test :app:testPublicDebugUnitTest :app:lintPublicDebug --no-configuration-cache
  ```
- Local installable debug APK:
  ```bash
  ./gradlew :app:assemblePublicDebug --no-configuration-cache
  ```
  Output: `apps/android/app/build/outputs/apk/public/debug/app-public-debug.apk`.
- Local preview APK:
  ```bash
  ./gradlew :app:assemblePublicPreview --no-configuration-cache
  ```

---

## 3. Architecture & Code Conventions
- **`:core:domain`** — Pure Kotlin models & engines (`UniversalPlanEngine`, `RecurrenceEngine`, `JalaliCalendar`, `HijriCalendar`, `CalendarOccasions`, `PersianTaskNlpParser`, `SmartBacklogPlanner`, `Sm2Scheduler`). Zero Android framework imports.
- **`:app`** — MVI (`BaseViewModel`), Room DB (`BejonbDatabase`, `BejonbMigrations`), DataStore, Koin DI (`AppModule.kt`), `FocusTimerService`, `AppUpdateChecker`, Compose Material 3 Expressive UI.
- **No Raw Hex Colors in Features:** Never use `Color(0x...)` inside `apps/android/app/src/main/kotlin/com/bejonb/feature/`. Always use `MaterialTheme.colorScheme.*` or `subjectPaletteFor(...)`.
- **Unified Pickers:** Use `BejonbTimePickerDialog`, `BejonbDatePickerDialog`, and `BejonbDurationPickerDialog` (`apps/android/app/src/main/kotlin/com/bejonb/ui/designsystem/BejonbPickers.kt`).
- **Persian Terminology & Typography:**
  - Friendly direct **«تو»** tone.
  - Use **«گروه»** (not «درس») and **«وظیفه / وظایف»** (not «تسک»).
  - Priorities follow 4-level Todoist system (`TaskPriority.P1`..`P4`).
  - Wrap mixed Latin/numeric fragments with `.bidiIsolate()` and format Persian numerals with `.toPersianDigits()`.
  - Keep Gregorian dates in English ASCII digits where designed (e.g., `22 Dec 2026`).
  - Font: `Estedad` (`apps/android/app/src/main/res/font/estedad_{regular,medium,semibold,bold}.ttf`).

---

## 4. Brand Identity & Design Tokens (Default Theme: `"bejonb"` / «بجنب»)
- **Indigo Dawn & Persian Rose** (in `apps/android/app/src/main/kotlin/com/bejonb/ui/designsystem/Theme.kt`):
  - **Dark:** bg `#0F121A` | surface `#1B202E` | primary `#B5C7F2` (`#2B3B61` container) | secondary `#F48FA0` (`#692234` container) | tertiary `#F29B8E`
  - **Light:** bg `#FBF8F7` | primary `#243150` | secondary `#C4455E` | tertiary `#B53029`
- **8 Built-in Theme Presets:** `بجنب`, `یاسی آرام`, `کاغذ گرم`, `نیلی زد`, `سبز آبی`, `اقیانوس`, `رز پاستلی`, `کهربایی`.
- **Brand Assets (`brand/`):** `bejonb_logo_color.png`, `bejonb_logo_mono.png`, `bejonb_logo_gray.png` (transparent PNGs — never put a white square box around the logo or split the 3 ribbons).
- **Navigation Layout (RTL):** Floating 4-tab dock (`امروز` → `تقویم` → `برنامه‌ریز` → `آمار`, right-to-left) + **separate circular `+` FAB on the RIGHT side** by default (user-toggleable left/right in Settings).
- **Walking-legs Artwork (`UpNextCard`):** `apps/android/app/src/main/res/drawable-nodpi/img_walking_steps.png` (top-aligned, tintable).

---

## 5. Pre-release Checks
- The legacy Room migration and story duration overflow have regression coverage and layout fixes, respectively.
- Verify release signing before publishing `v1.0.0`. Sideloaded GitHub APKs trigger Play Protect scanning.

---

## 6. Monorepo Subprojects (Single Workspace)
Open `/Users/parsosa/Documents/PulseAndroidAlpha` as the **single project root** for all Bejonb work:
- **Android App (`apps/android/`):** Gradle modules `:app` and `:core:domain` (`com.bejonb.app`, Kotlin + Compose + Room)
- **Web PWA (`apps/web/`):** Svelte 5 + Vite 7 + TypeScript strict offline PWA (`apps/web/AGENTS.md`, live cursor `apps/web/docs/progress/STATE.md`, plan `apps/web/docs/superpowers/plans/2026-12-23-bejonb-web-implementation-plan.md`, spec `apps/web/docs/superpowers/specs/2026-12-23-bejonb-web-design.md`). **Read `apps/web/AGENTS.md` and `apps/web/docs/progress/STATE.md` before working inside `apps/web/`.**
- **Desktop (`apps/desktop/`):** Placeholder for the future Tauri 2 shell.
- **Promo Video Workspace (`promo/` — gitignored local symlink):** Points to `/Users/parsosa/.gemini/antigravity/scratch/bejonb-promo/`. Do NOT commit MP4s or promo assets to the Android/web git repo.
  - Latest deliverable: `promo/bejonb-promo-v9.mp4` (`1080×1920`, `30fps`, `30.0s`, `7.3 MB`, `128 BPM`).
  - Source HTML: `promo/promo_v9.html` (deterministic `window.setTime(t)`).
  - Audio: `promo/build_audio_v8.py` → `promo/promo_audio_v8.wav` (`48kHz`, warm LPF Rhodes + pink noise rain/riser + real `res/raw/amb_rain.m4a` & `sfx_*.m4a`).
  - Renderer: `promo/render.py` (Playwright + FFmpeg).
  - Reference screenshots: `promo/real_shots/` (captured from real `Redmi Note 9 Pro`, `c2258234`, `1080×2400`).
  - Environment gotchas:
    - Use `executable_path="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"` in Playwright.
    - `/opt/homebrew/bin/ffmpeg` has native `aac`, no `libvorbis`.
    - No `numpy` installed in Python (stdlib + `PIL` only).
    - Keep `<html lang="fa" dir="ltr">` and put `dir="rtl"` only on inner containers.
  - Promo skills installed at: `~/.gemini/config/skills/` (`motion-design`, `apple-launch-film`, `launch-video`, `title-sequence-3d`, `motion-effects`, `animated-chart`, `reel-export`).

---

## 7. Upgrade Audit Docs
- `docs/upgrade/BASELINE.md`
- `docs/upgrade/IMPLEMENTATION_STATUS.md`
- `CLAUDE.md` (legacy Bejonb safety guide; keep aligned with this file)
