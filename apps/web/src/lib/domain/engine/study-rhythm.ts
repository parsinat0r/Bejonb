import { addDays, isIsoDate, todayIso, weekdayIso } from '../date/gregorian';
import { formatJalali } from '../date/jalali';
import { ONCE, type IsoDate, type ItemCompletion, type StudyItem, type StudySession } from '../model';

export interface FocusDayBar {
  localDate: IsoDate;
  weekdayShort: string;
  minutes: number;
  isToday: boolean;
}

export interface ActivityHeatCell {
  localDate: IsoDate;
  shortJalali: string;
  completedTasks: number;
  focusMinutes: number;
  level: 0 | 1 | 2 | 3 | 4;
  isFuture: boolean;
}

export interface StudyRhythmReport {
  last7DaysFocus: FocusDayBar[];
  weekFocusTotalMinutes: number;
  peakWindowLabel: string | null;
  bestWeekdayLabel: string | null;
  heatmapWeeks: ActivityHeatCell[][];
  activeDayCount: number;
}

// Upstream constants from StudyRhythmEngine.kt at 2b6c62a.
const WEEKDAY_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];
const WEEKDAY_FULL = ['شنبه‌ها', 'یکشنبه‌ها', 'دوشنبه‌ها', 'سه‌شنبه‌ها', 'چهارشنبه‌ها', 'پنجشنبه‌ها', 'جمعه‌ها'];

function irWeekday(iso: IsoDate): number {
  return (weekdayIso(iso) + 1) % 7; // 0 = Saturday .. 6 = Friday
}

function localHourAndWeekday(epochMs: number, timeZone: string): { hour: number; irWd: number } {
  const iso = todayIso(new Date(epochMs), timeZone);
  const parts = new Intl.DateTimeFormat('en-US', { hour: '2-digit', hourCycle: 'h23', timeZone }).formatToParts(epochMs);
  const hour = Math.max(0, Math.min(23, Number(parts.find((p) => p.type === 'hour')?.value ?? 0)));
  return { hour, irWd: irWeekday(iso) };
}

function heatLevel(score: number, isFuture: boolean): 0 | 1 | 2 | 3 | 4 {
  if (isFuture || score <= 0) return 0;
  if (score < 45) return 1;
  if (score < 120) return 2;
  if (score < 210) return 3;
  return 4;
}

export function computeUniversalRhythm(
  today: IsoDate,
  sessions: readonly StudySession[],
  completions: readonly ItemCompletion[],
  timeZone: string,
): StudyRhythmReport {
  const activeSessions = sessions.filter((s) => s.deletedAt == null && s.durationMinutes > 0);
  const focusByDate = new Map<IsoDate, number>();
  const focusByHourBucket = new Array<number>(12).fill(0);
  const focusByWeekday = new Array<number>(7).fill(0);

  for (const s of activeSessions) {
    focusByDate.set(s.localDate, (focusByDate.get(s.localDate) ?? 0) + s.durationMinutes);
    const { hour, irWd } = localHourAndWeekday(s.startedAt, timeZone);
    focusByHourBucket[Math.floor(hour / 2)]! += s.durationMinutes;
    focusByWeekday[irWd]! += s.durationMinutes;
  }

  const completedByDate = new Map<IsoDate, number>();
  const completedByWeekday = new Array<number>(7).fill(0);
  for (const c of completions) {
    if (c.deletedAt != null || !c.done) continue;
    const dateKey = c.completedAt != null
      ? todayIso(new Date(c.completedAt), timeZone)
      : (c.occurrenceDate !== ONCE && isIsoDate(c.occurrenceDate) ? c.occurrenceDate : null);
    if (!dateKey) continue;
    completedByDate.set(dateKey, (completedByDate.get(dateKey) ?? 0) + 1);
    completedByWeekday[irWeekday(dateKey)]! += 1;
  }

  const last7DaysFocus: FocusDayBar[] = Array.from({ length: 7 }, (_, i) => {
    const localDate = addDays(today, -(6 - i));
    return {
      localDate,
      weekdayShort: WEEKDAY_SHORT[irWeekday(localDate)]!,
      minutes: focusByDate.get(localDate) ?? 0,
      isToday: localDate === today,
    };
  });

  const maxBucket = Math.max(...focusByHourBucket);
  const maxBucketIdx = maxBucket > 0 ? focusByHourBucket.indexOf(maxBucket) : -1;
  const peakWindowLabel = maxBucketIdx >= 0 ? `${maxBucketIdx * 2} تا ${maxBucketIdx * 2 + 2}` : null;

  const maxFocusWd = Math.max(...focusByWeekday);
  const maxTaskWd = Math.max(...completedByWeekday);
  const bestWeekdayLabel = maxFocusWd > 0
    ? WEEKDAY_FULL[focusByWeekday.indexOf(maxFocusWd)]!
    : maxTaskWd > 0
      ? WEEKDAY_FULL[completedByWeekday.indexOf(maxTaskWd)]!
      : null;

  const currentWeekStart = addDays(today, -irWeekday(today));
  const firstWeekStart = addDays(currentWeekStart, -49);
  const heatmapWeeks: ActivityHeatCell[][] = Array.from({ length: 8 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const localDate = addDays(firstWeekStart, w * 7 + d);
      const isFuture = localDate > today;
      const completedTasks = completedByDate.get(localDate) ?? 0;
      const focusMinutes = focusByDate.get(localDate) ?? 0;
      const score = completedTasks * 25 + focusMinutes;
      return {
        localDate,
        shortJalali: formatJalali(localDate, 'short'),
        completedTasks,
        focusMinutes,
        level: heatLevel(score, isFuture),
        isFuture,
      };
    }),
  );

  const activeDayCount = heatmapWeeks.flat().filter((cell) => !cell.isFuture && cell.level > 0).length;

  return {
    last7DaysFocus,
    weekFocusTotalMinutes: last7DaysFocus.reduce((sum, b) => sum + b.minutes, 0),
    peakWindowLabel,
    bestWeekdayLabel,
    heatmapWeeks,
    activeDayCount,
  };
}

// Web-only projection wrapper excluding completions belonging to deleted items.
export function computeRhythm(
  today: IsoDate,
  sessions: readonly StudySession[],
  items: readonly StudyItem[],
  completions: readonly ItemCompletion[],
  timeZone: string,
): StudyRhythmReport {
  const liveIds = new Set(items.filter((i) => i.deletedAt == null).map((i) => i.id));
  const filtered = completions.filter((c) => liveIds.has(c.itemId));
  return computeUniversalRhythm(today, sessions, filtered, timeZone);
}
