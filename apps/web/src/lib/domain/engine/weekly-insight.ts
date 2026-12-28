import { isIsoDate, weekdayIso } from '../date/gregorian';
import type { IsoDate, StudySession } from '../model';

export type WeeklyInsight =
  | { kind: 'PeakFocusWindow'; startHour: number; endHour: number; sessionCount: number }
  | { kind: 'TypicalSessionLength'; medianMinutes: number; sessionCount: number }
  | { kind: 'MostActiveDay'; dayOfWeek: number; totalMinutes: number };

export interface WeeklyReflectionSummary {
  totalFocusMinutes: number;
  validSessionCount: number;
  activeDaysCount: number;
  insights: WeeklyInsight[];
}

// Upstream constants from WeeklyInsightEngine.kt at 2b6c62a.
const MIN_MEANINGFUL_MINUTES = 5;
const MIN_SESSIONS_FOR_PATTERN = 5;
const MIN_DISTINCT_DAYS = 3;
const MAX_INSIGHTS = 2;

function localHour(epochMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', { hour: '2-digit', hourCycle: 'h23', timeZone }).formatToParts(epochMs);
  return Math.max(0, Math.min(23, Number(parts.find((p) => p.type === 'hour')?.value ?? 0)));
}

export function analyzeWeek(
  sessions: readonly StudySession[],
  weekStart: IsoDate,
  weekEnd: IsoDate,
  timeZone: string,
): WeeklyReflectionSummary {
  const valid = sessions.filter(
    (s) =>
      s.deletedAt == null &&
      s.durationMinutes >= MIN_MEANINGFUL_MINUTES &&
      isIsoDate(s.localDate) &&
      s.localDate >= weekStart &&
      s.localDate <= weekEnd,
  );

  const totalFocusMinutes = valid.reduce((sum, s) => sum + s.durationMinutes, 0);
  const activeDays = new Set(valid.map((s) => s.localDate));
  const insights: WeeklyInsight[] = [];

  // 1. Peak 2-hour focus window (>= 5 sessions across >= 3 distinct days)
  if (valid.length >= MIN_SESSIONS_FOR_PATTERN && activeDays.size >= MIN_DISTINCT_DAYS) {
    const buckets = new Map<number, { count: number; total: number }>();
    for (const s of valid) {
      if (s.startedAt <= 0) continue;
      const bucket = Math.floor(localHour(s.startedAt, timeZone) / 2) * 2;
      const prev = buckets.get(bucket) ?? { count: 0, total: 0 };
      buckets.set(bucket, { count: prev.count + 1, total: prev.total + s.durationMinutes });
    }
    const best = [...buckets.entries()].sort(
      (a, b) => b[1].total - a[1].total || b[1].count - a[1].count || a[0] - b[0],
    )[0];
    if (best && best[1].count >= 2) {
      insights.push({
        kind: 'PeakFocusWindow',
        startHour: best[0],
        endHour: Math.min(24, best[0] + 2),
        sessionCount: best[1].count,
      });
    }
  }

  // 2. Typical (median) completed session length (>= 5 sessions)
  if (insights.length < MAX_INSIGHTS && valid.length >= MIN_SESSIONS_FOR_PATTERN) {
    const sorted = valid.map((s) => s.durationMinutes).sort((a, b) => a - b);
    insights.push({
      kind: 'TypicalSessionLength',
      medianMinutes: sorted[Math.floor(sorted.length / 2)]!,
      sessionCount: valid.length,
    });
  }

  // 3. Most active ISO weekday (natural Monday..Sunday order, smallest weekday tie-break)
  if (insights.length < MAX_INSIGHTS && activeDays.size >= MIN_DISTINCT_DAYS) {
    const byDay = new Map<number, number>();
    for (const s of valid) {
      const wd = weekdayIso(s.localDate);
      byDay.set(wd, (byDay.get(wd) ?? 0) + s.durationMinutes);
    }
    const top = [...byDay.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
    if (top) {
      insights.push({ kind: 'MostActiveDay', dayOfWeek: top[0], totalMinutes: top[1] });
    }
  }

  return {
    totalFocusMinutes,
    validSessionCount: valid.length,
    activeDaysCount: activeDays.size,
    insights: insights.slice(0, MAX_INSIGHTS),
  };
}
