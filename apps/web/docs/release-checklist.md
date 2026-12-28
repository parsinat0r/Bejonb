# Bejonb Web · First public release

**Hold production.** On 27 December 2026 (Tehran), the [candidate](https://37b9705d.bejonb.pages.dev/today) served build `51074a02c326858bf99c16fed20ae1108545118a`. The [production root](https://bejonb.pages.dev/) and [start page](https://bejonb.pages.dev/today) both returned HTTP 404. Cloudflare listed no production deployments for `bejonb`. This is a first launch with no previous production build to restore.

## Before promotion

- [x] Reproduce the candidate from tracked files with a frozen lockfile. Compare the preview HTML, service worker, manifest and all four install icons with the build. See the [verification record](qa/M9.md#first-public-release-review).
- [x] Exercise first launch, offline task creation and reload, direct offline navigation, Focus recovery and Review on the preview. Exercise update deferral and acceptance on a single local origin.
- [ ] Resolve the delayed setup exit. In a clean profile open Today, wait three seconds and choose «رد کردن». The Today tour should start after idle without requiring a reload. Cover both immediate and delayed exits, including immediate Add taking priority.
- [ ] Keep all four dock destinations legible at 320 px with 200% text. The selected Plan label overlaps adjacent icons. Test every selection in both themes and with either FAB position.
- [ ] Resolve the intermittent dark-mode Focus navigation and group deletion confirmation failures. Require a clean WebKit run without retries.
- [ ] Meet the 1.50 s slow-4G largest contentful paint target. Remeasure the final preview and check the full startup waterfall, including background tab preloading.
- [ ] Finish the outstanding Mac checks in [M4](qa/M4.md), [M5](qa/M5.md), [M6](qa/M6.md) and [M7](qa/M7.md). Complete the remaining accessibility, install-detection and Safari interaction checks in [M9](qa/M9.md).
- [ ] Review the development dependency advisories. Get passing [Web CI](../../../.github/workflows/web-ci.yml) results for the exact release revision and retain the Lighthouse reports. No Actions run was listed for `51074a0`. The Lighthouse workflow under `apps/web/.github/workflows/` is outside the repository's root workflows directory.
- [ ] Confirm the public release identifier and changelog. The private package currently says `0.0.0`. Use the commit and worker hash to identify test builds.
- [ ] Freeze the final candidate and complete the [14 required iPhone checks](qa/M9.md#one-physical-iphone-pass-before-promotion) on iOS 17.4+ in Safari and from the Home Screen. Record model, iOS version, build, date and outcomes. For the update check, first cache an older build on the same preview alias. Use synthetic data.
- [ ] Retain a tested fallback artifact and agree on a first-launch recovery procedure before publishing. Preserve the production origin and IndexedDB. Never clear site data to roll back.

## Reproduce the local checks

Run from `apps/web` with Node 22 and pnpm 10.34.10. Build first because the audio budget tests inspect `dist/assets`.

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm build
TZ=Asia/Tehran pnpm test
TZ=UTC pnpm test
pnpm size
pnpm exec playwright install webkit
pnpm test:e2e --workers=2 --retries=0
```

Run `pnpm audit` separately to review current dependency advisories. Recheck the new preview after any change to the shipped files.

## After approval

- [ ] Publish only the accepted static `dist/` to Cloudflare Pages project `bejonb`. Record the deployment ID, source SHA, entry asset, worker hash and fallback location.
- [ ] Check the production root, all four deep links, HTTPS response headers, manifest, icon sizes, `/today` start URL, worker scope `/` and `no-cache` on `/sw.js`. Check for preview-only indexing restrictions.
- [ ] Use a clean Mac browser profile for a production task, offline reload, backup and restore. Verify the update path on a prior cache when available. If a smoke check fails, stop rollout and use the prepared recovery procedure.

## Tester notes

On iPhone, open the candidate in Safari and choose Share → Add to Home Screen. Open **Bejonb** from the icon and let the offline cache finish installing while online. Safari, Home Screen, preview and production may have separate storage. There is no account or automatic sync.

Before switching installations, open «تنظیمات» → «داده‌ها و حریم خصوصی» → «ذخیره فایل». In the destination, use «انتخاب فایل», inspect the preview and choose merge or replacement carefully. Replacement overwrites current records. Keep review photos separately and re-enter any optional AI provider key. The backup excludes both. Direct AI requests use the selected external provider.
