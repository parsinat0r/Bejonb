<div dir="rtl">

# بجنب | Bejonb

بجنب یک برنامه‌ریز فارسی و آفلاین برای اندروید و وبه. از صفحهٔ «امروز» یک کار رو انتخاب کن، زمان‌سنج رو بزن و ببین تا آخر روز چقدر پیش رفتی.

</div>

![بجنب! فردا خودش کلی کار داره. نمای «امروز» در نسخهٔ وب بجنب](docs/assets/bejonb-poster.png)

[![GitHub release](https://img.shields.io/github/v/release/theParsosa/Bejonb?include_prereleases&color=243150)](https://github.com/theParsosa/Bejonb/releases)
![Android 8.0+](https://img.shields.io/badge/Android-8.0%2B-243150)
[![Web CI](https://github.com/theParsosa/Bejonb/actions/workflows/web-ci.yml/badge.svg)](https://github.com/theParsosa/Bejonb/actions/workflows/web-ci.yml)

<div dir="rtl">

## دسترسی به بجنب

نسخهٔ آزمایشی اندروید برای دانلود آماده‌ست. [نسخهٔ وب](apps/web) هنوز در حال توسعه‌ست و می‌تونی با راهنمای پایین صفحه روی دستگاه خودت اجراش کنی.

### نصب روی اندروید

۱. [صفحهٔ انتشارها](https://github.com/theParsosa/Bejonb/releases) رو باز کن و توضیحات تازه‌ترین نسخهٔ آزمایشی رو بخون.

۲. از بخش **Assets** فایل با پسوند `.apk` رو دانلود کن. فایل‌های **Source code** برای نصب روی گوشی نیستن.

۳. فایل رو روی گوشی یا تبلت با اندروید ۸ یا بالاتر باز کن و مراحل نصب رو دنبال کن.

**اگر نسخهٔ قبلی رو داری، اول از تنظیمات پشتیبان بگیر.** از نسخهٔ `1.0.0-rc.3` شناسهٔ برنامه `com.bejonb.app` شده. اندروید این نسخه رو جدا نصب می‌کنه و داده‌ها خودکار منتقل نمی‌شن. تا وقتی اطلاعاتت رو در نسخهٔ جدید بررسی نکردی، نسخهٔ قبلی رو نگه دار.

## از کجا شروع کنم؟

- **امروز** — با دکمهٔ «+» وظیفه بساز، گروه و اولویتش رو انتخاب کن و از کنار همون وظیفه تمرکز رو شروع کن.
- **تقویم** — تاریخ شمسی، میلادی و قمری رو کنار هم ببین. یک روز رو انتخاب کن و «+» رو بزن تا وظیفه برای همون روز ثبت بشه.
- **برنامه‌ریز** — کارهای بدون تاریخ رو توی صندوق نگه دار. برای مرور برنامه از نمای فهرست، تقویم یا تابلوی گروه‌ها استفاده کن.
- **آمار** — زمان تمرکز و پیشرفتت رو بررسی کن و «کارت امروز» رو به اشتراک بذار.

توی تنظیمات می‌تونی هدف روزانهٔ تمرکز و تقویم اصلی رو تغییر بدی یا راهنمای هر بخش رو دوباره ببینی.

## بازخورد نسخهٔ آزمایشی

اگر به مشکلی برخوردی، توی [گزارش مشکل](https://github.com/theParsosa/Bejonb/issues/new) مدل گوشی، نسخهٔ اندروید و بجنب، قدم‌هایی که برداشتی، نتیجهٔ مورد انتظار و اتفاقی که افتاد رو بنویس. قبل از فرستادن تصویر، اطلاعات شخصی رو بپوشون.

## هویت بصری

تم پیش‌فرض بجنب از رنگ‌های **Indigo Dawn** و **Persian Rose** و قلم استعداد استفاده می‌کنه. [نشان رنگی](brand/bejonb_logo_color.png) و [نشان تک‌رنگ](brand/bejonb_logo_mono.png) پس‌زمینهٔ شفاف دارن. سه نوار نشان رو یکپارچه و بدون قاب سفید استفاده کن.

</div>

## Development

Bejonb is a Persian-first, offline-first planner. The Android app uses Kotlin, Jetpack Compose, Material 3, Room and Koin. [Domain engines](apps/android/core/domain) are pure Kotlin.

### Android

Use JDK 21 and Android SDK Platform 37. Set `ANDROID_HOME` or configure `sdk.dir` in `apps/android/local.properties`. From the repository root, run

```sh
cd apps/android
./gradlew :core:domain:test :app:testPublicDebugUnitTest :app:lintPublicDebug --no-configuration-cache
./gradlew :app:assemblePublicDebug --no-configuration-cache
```

The debug APK is at `app/build/outputs/apk/public/debug/app-public-debug.apk` relative to `apps/android`. Use a separate test device or emulator if you already have the signed release installed. Debug and release builds share a package ID and use different signing keys.

### Web

The [Svelte PWA](apps/web) is in development. Use Node.js 22 and pnpm 10. From the repository root, run

```sh
cd apps/web
pnpm install --frozen-lockfile
pnpm check && pnpm test && pnpm build && pnpm size
pnpm dev
```
