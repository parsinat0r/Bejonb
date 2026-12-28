# Android oracle fixtures

The Android sources under `source/` are verbatim copies from Bejonb commit
`2b6c62a` (public edition). Each original path, Git blob and SHA-256 is listed
in `design/upstream/MANIFEST.json`. Update the provenance and the source hash
whenever replacing a fixture. Label any derived JSON fixture and record the
source inputs. Web builds and tests use the in-repository copies.

`model-defaults.test.ts` asserts the canonical StudyItem field set, backup
preference defaults, first-run settings, priority aliases and snapshot/key
constructors. Task 8.2 owns the JSON round-trip rules. It fills omitted fields
from the Android serializer defaults, ignores extra keys, and preserves known
records, tombstones and well-formed orphaned references.

Task 1.2 pins `JalaliDate.kt`, `HijriCalendar.kt`, `BidiText.kt`,
`DurationFormatting.kt` and their four relevant test sources. The web tests
copy the Android expectations and add separate cases for IANA wall-time
resolution, the exact tabular Hijri date 2026-06-25, and ASCII numeric isolates
in Persian text. The latter is the web behavior specified by Task 1.2.

Task 1.3 pins `BejonbRepository.kt`, `UniversalDao.kt` and `UserDao.kt` for
record behavior and read ordering. The storage transport is web-specific:
`repository.test.ts` exercises real IndexedDB transactions through
`fake-indexeddb`, including a transaction aborted after its put request succeeds.

Task 1.4 pins Android’s `MainActivity.kt` and `strings.xml` for the
overlay-first Back behavior, dock order and 14 px scroll threshold. The pinned
tab labels are «امروز»، «تقویم»، «برنامه‌ریز» and «آمار».

Task 1.5 pins `SwipeRow.kt`, `MotionPrimitives.kt` and `TaskEditorSheet.kt` for
drag response, accessibility actions and modal behavior. The web plan defines
the persistent action tray, sheet snap thresholds and browser Back handling.
The Sheet and SwipeRow browser fixture is served from the test-only Vite server.

Task 1.6 pins `TodayScreen.kt`, `TodayViewModel.kt`, `JalaliMonthCalendar.kt`
and `RecurrenceEngine.kt` for Today copy, Saturday-first calendar layout, and
read-only occurrence matching. Recurrence scope edits still belong to M2.

Task 2.1 pins `PersianTaskNlpParser.kt` and `PersianTaskNlpParserTest.kt`.
`nlp-cases.json` contains 28 inputs from the 15 JUnit methods and 15 extra
regression inputs. The expected fields were captured by running the pinned
parser on the JVM with its pinned Jalali and model dependencies. Dates and
priorities are serialized as strings and Kotlin sets as arrays in iteration
order. Each original case records the corresponding test method and line.

Task 2.2 pins `BejonbPickers.kt` for the Persian date, time and duration
picker labels. The editor reuses the already pinned `TaskEditorSheet.kt` for
suggestion and quick-edit copy. The web duration slider uses the 1–360 minute
range specified in the web design.

Task 2.3 pins `RecurrenceEngineTest.kt` and reuses the pinned
`RecurrenceEngine.kt` and `JalaliDate.kt`. The derived
`recurrence-matrix.json` runs each stored rule and the common anchor through
the Kotlin engine for all 394 days from 2024-02-24 through 2025-03-23. Each
ascending day contributes a `1` when the task occurs or a `0` otherwise.
The interval covers Gregorian February 29 and the Jalali leap Esfand ending.

Task 2.5 pins `SubjectTokenColors.kt` for the group color roles and stored icon keys. The web uses its existing sprite glyphs for those keys and the pinned Today fallback «عمومی».

Task 3.1 pins the three Android plan, next-action and backlog engine sources
and their JUnit tests, the legacy date resolver, and the recovery sheet's
choice definitions. The derived `plan-engine-cases.json` captures the pinned
Kotlin engines' output for the planless and phased inputs mirrored by the
three web test files. The phased Kotlin case receives the resolved legacy
move as input, after calling the pinned date resolver. The source-to-branch
map records the additional web rules and the universal backlog path.

Task 3.2 pins `PlanScreen.kt` for toolbar and frame labels (lines 214–267 and
479–503), board status labels (578–600) and the add-to-day action (711–720).
The selected-month list and the cap and burnup controls follow the web plan.
The WebKit tests use date and task fixtures built from the web backup model.

Task 4.1 pins `CalendarOccasions.kt`, `IranianHolidays.kt` and
`StudyRhythmAndHolidayTest.kt` and reuses the pinned `CalendarOccasionsTest.kt`.
`src/lib/domain/date/occasion-data.json` is mechanically extracted from those
pinned sources with matching SHA-256 provenance and exact counts (221 occasions,
54 official holidays). `occasion-cases.json` records the representative holiday,
red-day, category, leap-year and day-256 verification cases.

Task 5.1 pins `FocusSessionRecovery.kt` from `2b6c62a` for deterministic log IDs
and recovery invariants. `focus-cases.json` records the Pomodoro defaults, log ID
matrix and 59 s / 60 s early-finish boundary.

Task 5.3 + W03 pins `amb_brown.m4a`, `amb_rain.m4a`, `amb_white.m4a`,
`amb_wind.m4a`, `sfx_finish_bell.m4a`, `sfx_finish_chime.m4a` and
`sfx_finish_ping.m4a` from `app/src/main/res/raw/` into `public/audio/` with
runtime-only caching via `public/focus-media.json`.

Task 6.1 + W04 pins `Sm2Scheduler.kt` and `Sm2SchedulerTest.kt` from `2b6c62a`
and records the hand-verified AGAIN/HARD/GOOD/EASY and leap-day cases in
`sm2-cases.json`.

Task 7.1 pins `StudyRhythmEngine.kt`, `WeeklyInsightEngine.kt` and
`WeeklyInsightEngineTest.kt` from `2b6c62a` and records the Tehran window and
stepped heat boundaries in `analytics-cases.json`.
