# AGENTS.md — Bejonb Web

This directory (`apps/web/` in the monorepo) is the project root for **Bejonb Web**, an iPhone-first, local-only Svelte 5 PWA port of the Android app Bejonb (بجنب). Any model or harness can resume work here.

## Read first on every resume

1. `docs/progress/STATE.md` — live cursor: current task, next exact step, environment, last verified command, blockers.
2. `docs/superpowers/plans/2026-12-23-bejonb-web-implementation-plan.md` — the execution plan. Find the first unchecked `- [ ]` step in task order and continue from there.
3. `docs/superpowers/specs/2026-12-23-bejonb-web-design.md` — authoritative design/spec (a plan task may not silently contradict it).
4. `docs/decisions/0001-platform.md` — locked platform decisions.
5. `git status` and `git log --oneline -5`.

If `STATE.md` and the plan disagree, **`STATE.md`'s "Next action" wins** for the immediate step; verify against the plan and fix the drift.

## How work proceeds (resumable rules)

- Work **one task at a time** in plan order. Follow TDD: write the failing test, run it and see it fail, implement the minimum, run it green, run the task's listed checks (`pnpm check`, `pnpm test`, `pnpm test:e2e`, `pnpm build`, `pnpm size` as applicable), then commit.
- **Tick a plan checkbox only after its evidence exists** (test output, command, artifact). Never tick a box because code "looks done".
- **Commit after every completed task or meaningful pipeline stage.** Commit messages follow the plan. Never leave the tree in a broken state without recording exactly where you stopped.
- **Before ending a turn, running low on context, or switching model/harness:** update `docs/progress/STATE.md` (task, step, files touched, exact next command, blockers), make sure uncommitted changes are either finished+committed or described precisely in `STATE.md`, and commit (`chore: checkpoint progress` if between tasks). Do not leave unexplained half-edits.
- Record each completed task's verification evidence (command + observed result) in `STATE.md`; keep it short. Full logs belong in the task's own test output, not in `STATE.md`.
- Prefer small, vertical, verified commits over large unverified batches. If a check fails, stop and fix it rather than skipping to the next task.
- If something in the spec/Android oracle is ambiguous or contradictory: do not guess silently — note the question in `STATE.md` under **Open questions/blockers**, implement the smallest spec-consistent thing (or stop if it blocks the task), and surface it to the user.

## Boundaries

- All web project paths are relative to this directory. Do not scatter files outside it.
- The sibling project (`../android`) is the **read-only Android oracle**. Existing upstream copies are pinned to `2b6c62a`. Copy upstream values/fixtures into `design/upstream/` or `tests/fixtures/android/` with pinned hashes; the web build/tests must never read the Android folders at build or test time. Never edit the Android folders during web-only tasks.
- v1 is **local-only**: no backend, accounts, cloud sync, analytics, telemetry, remote fonts/icons/scripts or CSS/icon/animation libraries. No production secrets in the repo or CI.
- Launcher/PWA name is **`Bejonb`**; in-app brand stays «بجنب»; Persian RTL, Saturday-first week, iOS Safari 17.4+ installed baseline.
- Keep every runtime/performance budget in the plan's Global Constraints. If a budget fails, report it; do not weaken it silently.

## Environment

- Node 22 LTS (verified: `v22.23.1`), pnpm 10 (installed at `~/.local/bin/pnpm`; if missing: `npm i -g pnpm@10` or `npx pnpm@10`), macOS.
- The Git repository root is `../..` (`theParsosa/Bejonb`). Web CI lives at `../../.github/workflows/web-ci.yml`.
- Package manager is **pnpm** (`pnpm-lock.yaml` committed). Do not switch to npm/yarn.
- Time zone for tests: `Asia/Tehran` where a zone matters; dates are local-date `YYYY-MM-DD` via `todayIso()` helpers — never `toISOString().slice(0,10)`.

## Checkpoints for harness/model switching

If the model is switched mid-task, the new agent should:
1. Read `STATE.md`.
2. Run `git status` and the last failing command recorded there (if any).
3. Continue from the exact "Next action"; if `STATE.md` is missing/stale, fall back to the plan's first unchecked box and check `git log -1 --stat`.
