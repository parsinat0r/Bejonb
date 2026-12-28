import { formatJalali } from '../domain/date/jalali';
import { addDays, todayIso } from '../domain/date/gregorian';
import { subjectProgress } from '../domain/engine/analytics';
import { visibleToday } from '../../routes/today/today-selectors';
import type { CompletionMap, DayOverride, IsoDate, ItemCompletion, StudyItem, StudyPlan, StudySession, Subject } from '../domain/model';
import { formatDuration } from '../domain/text/duration';
import { toPersianDigits } from '../domain/text/digits';

export type StudyStoryStyle = 'SOFT_PASTEL' | 'EDITORIAL_TINT' | 'QUIET_NIGHT';

export const STUDY_STORY_STYLES: ReadonlyArray<{ id: StudyStoryStyle; labelFa: string }> = [
  { id: 'SOFT_PASTEL', labelFa: 'پاستل روشن' },
  { id: 'EDITORIAL_TINT', labelFa: 'کارت اصلی تم' },
  { id: 'QUIET_NIGHT', labelFa: 'شب آرام' },
];

export interface StudyStoryData {
  localDate: IsoDate;
  jalaliDateText: string;
  dayNumber: number | null;
  totalPlanDays: number;
  phaseTitle: string;
  completedMinutes: number;
  plannedMinutes: number;
  focusMinutesToday: number;
  displayedStudyMinutes: number;
  measureLabel: 'تمرکز ثبت‌شده' | 'زمان وظایف انجام‌شده';
  completedTasks: number;
  totalTasks: number;
  isFloorComplete: boolean;
  dayProgressPercent: number | null;
  activeDaysCount: number;
  activeDaysWindowStart: IsoDate;
  activeDaysWindowEnd: IsoDate;
  overallCompletedTasks: number;
  overallTotalTasks: number;
  overallProgressPercent: number | null;
  topSubjects: Array<[name: string, minutes: number]>;
  accessibleDescription: string;
}

export interface StudyStoryInput {
  date: IsoDate;
  today: IsoDate;
  items: readonly StudyItem[];
  rawItems?: readonly StudyItem[];
  plan?: StudyPlan | null;
  overrides?: readonly DayOverride[];
  completions: readonly ItemCompletion[];
  sessions: readonly StudySession[];
  subjects: readonly Subject[];
  dayNumber?: number | null;
  totalPlanDays?: number;
  phaseTitle?: string | null;
  timeZone?: string;
}

export function buildStoryData(input: StudyStoryInput): StudyStoryData {
  const tz = input.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const completionMap: CompletionMap = Object.fromEntries(
    input.completions.map((c) => [`${c.itemId}|${c.occurrenceDate}`, c]),
  );
  const agenda = visibleToday(input.items, completionMap, input.date);
  const all = [...agenda.pending, ...agenda.completed];
  const plannedMinutes = all.reduce((sum, { item }) => sum + Math.max(0, item.estimatedMinutes), 0);
  const completedMinutes = agenda.completed.reduce((sum, { item }) => sum + Math.max(0, item.estimatedMinutes), 0);
  const focusMinutesToday = input.sessions
    .filter((s) => s.deletedAt === null && s.localDate === input.date && s.durationMinutes > 0)
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  const displayedStudyMinutes = Math.max(completedMinutes, focusMinutesToday);
  const measureLabel: StudyStoryData['measureLabel'] =
    focusMinutesToday > 0 && focusMinutesToday >= completedMinutes
      ? 'تمرکز ثبت‌شده'
      : 'زمان وظایف انجام‌شده';

  const completedTasks = agenda.completed.length;
  const totalTasks = all.length;
  const floor = all.filter(({ item }) => item.priority === 'P1');
  const isFloorComplete = floor.length > 0 && floor.every(({ done }) => done);

  const activeDaysWindowEnd = input.date;
  const activeDaysWindowStart = addDays(input.date, -6);
  const activeDates = new Set<string>();
  for (const s of input.sessions) {
    if (s.deletedAt !== null || s.durationMinutes <= 0) continue;
    if (s.localDate >= activeDaysWindowStart && s.localDate <= activeDaysWindowEnd) {
      activeDates.add(s.localDate);
    }
  }
  for (const c of input.completions) {
    if (c.deletedAt !== null || !c.done) continue;
    const d = c.occurrenceDate === 'ONCE'
      ? (c.completedAt ? todayIso(new Date(c.completedAt), tz) : null)
      : c.occurrenceDate;
    if (d && d >= activeDaysWindowStart && d <= activeDaysWindowEnd) activeDates.add(d);
  }
  const activeDaysCount = activeDates.size;

  const subjectNames = new Map(input.subjects.filter((s) => s.deletedAt === null).map((s) => [s.id, s.name]));
  const totals = new Map<string, number>();
  const order: string[] = [];
  for (const { item } of agenda.completed) {
    const mins = Math.max(0, item.estimatedMinutes);
    if (mins <= 0) continue;
    const name = (item.subjectId && subjectNames.get(item.subjectId)) || 'عمومی';
    if (!totals.has(name)) {
      totals.set(name, 0);
      order.push(name);
    }
    totals.set(name, (totals.get(name) ?? 0) + mins);
  }
  const topSubjects = order
    .map((name, idx): [string, number, number] => [name, totals.get(name) ?? 0, idx])
    .filter(([, mins]) => mins > 0)
    .sort((a, b) => b[1] - a[1] || a[2] - b[2])
    .slice(0, 3)
    .map(([name, mins]): [string, number] => [name, mins]);

  const dayProgressPercent = plannedMinutes > 0
    ? Math.max(0, Math.min(100, Math.floor((completedMinutes / plannedMinutes) * 100)))
    : null;

  const allProgress = subjectProgress(
    {
      plan: input.plan ?? null,
      items: input.rawItems ?? input.items,
      completions: completionMap,
      overrides: input.overrides ?? [],
      today: input.today,
    },
    input.subjects,
  );
  const overallCompletedTasks = allProgress.reduce((sum, row) => sum + row.completedCount, 0);
  const overallTotalTasks = allProgress.reduce((sum, row) => sum + row.totalCount, 0);
  const overallProgressPercent = overallTotalTasks > 0
    ? Math.max(0, Math.min(100, Math.floor((overallCompletedTasks / overallTotalTasks) * 100)))
    : null;

  const jalaliDateText = formatJalali(input.date, 'long');
  const phaseTitle = plannedMinutes > 0
    ? (input.phaseTitle?.trim() || 'برنامه روز')
    : 'بدون برنامه';
  const dayNumber = input.dayNumber ?? null;
  const totalPlanDays = input.totalPlanDays ?? 0;

  const accessibleDescription = [
    `کارت امروزِ بجنب برای ${jalaliDateText}.`,
    `${measureLabel}: ${formatDuration(displayedStudyMinutes)}.`,
    ...(completedMinutes > 0 && focusMinutesToday > 0
      ? [measureLabel === 'تمرکز ثبت‌شده'
        ? `زمان وظایف انجام‌شده: ${formatDuration(completedMinutes)}.`
        : `تمرکز ثبت‌شده: ${formatDuration(focusMinutesToday)}.`]
      : []),
    dayProgressPercent !== null
      ? `وظایف روز: ${toPersianDigits(completedTasks)} از ${toPersianDigits(totalTasks)} (${toPersianDigits(dayProgressPercent)}٪ انجام شده).`
      : 'بدون برنامه ثبت‌شده برای این روز.',
    `روزهای فعال (۷ روز تا ${jalaliDateText}): ${toPersianDigits(activeDaysCount)}.`,
    overallProgressPercent !== null
      ? `پیشرفت کل همهٔ گروه‌ها: ${toPersianDigits(overallCompletedTasks)} از ${toPersianDigits(overallTotalTasks)} (${toPersianDigits(overallProgressPercent)}٪).`
      : 'پیشرفت کل همهٔ گروه‌ها: —.',
    ...(topSubjects.length > 0
      ? [`گروه‌های برتر: ${topSubjects.map(([name, mins]) => `${name} ${formatDuration(mins)}`).join('، ')}.`]
      : []),
  ].join(' ');

  return {
    localDate: input.date,
    jalaliDateText,
    dayNumber,
    totalPlanDays,
    phaseTitle,
    completedMinutes,
    plannedMinutes,
    focusMinutesToday,
    displayedStudyMinutes,
    measureLabel,
    completedTasks,
    totalTasks,
    isFloorComplete,
    dayProgressPercent,
    activeDaysCount,
    activeDaysWindowStart,
    activeDaysWindowEnd,
    overallCompletedTasks,
    overallTotalTasks,
    overallProgressPercent,
    topSubjects,
    accessibleDescription,
  };
}
