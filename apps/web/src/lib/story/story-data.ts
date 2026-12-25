import { formatJalali } from '../domain/date/jalali';
import { todayIso } from '../domain/date/gregorian';
import { visibleToday } from '../../routes/today/today-selectors';
import type { CompletionMap, IsoDate, ItemCompletion, StudyItem, StudySession, Subject } from '../domain/model';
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
  activeDaysCount: number;
  overallProgressPercent: number;
  topSubjects: Array<[name: string, minutes: number]>;
  accessibleDescription: string;
}

export interface StudyStoryInput {
  date: IsoDate;
  today: IsoDate;
  items: readonly StudyItem[];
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

  const activeDates = new Set<string>();
  for (const c of input.completions) {
    if (c.deletedAt !== null || !c.done) continue;
    const d = c.occurrenceDate === 'ONCE'
      ? (c.completedAt ? todayIso(new Date(c.completedAt), tz) : input.date)
      : c.occurrenceDate;
    if (d <= input.today) activeDates.add(d);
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

  const overallProgressPercent = plannedMinutes > 0
    ? Math.max(0, Math.min(100, Math.round((completedMinutes / plannedMinutes) * 100)))
    : 0;

  const jalaliDateText = formatJalali(input.date, 'long');
  const phaseTitle = plannedMinutes > 0
    ? (input.phaseTitle?.trim() || 'برنامه روز')
    : 'بدون برنامه';
  const dayNumber = input.dayNumber ?? null;
  const totalPlanDays = input.totalPlanDays ?? 0;

  const accessibleDescription = [
    `کارت داستان مطالعه بجنب برای ${jalaliDateText}.`,
    `${measureLabel}: ${formatDuration(displayedStudyMinutes)}.`,
    ...(completedMinutes > 0 && focusMinutesToday > 0
      ? [measureLabel === 'تمرکز ثبت‌شده'
        ? `زمان وظایف انجام‌شده: ${formatDuration(completedMinutes)}.`
        : `تمرکز ثبت‌شده: ${formatDuration(focusMinutesToday)}.`]
      : []),
    plannedMinutes > 0
      ? `پیشرفت روز: ${toPersianDigits(completedTasks)} از ${toPersianDigits(totalTasks)} وظیفه (${toPersianDigits(overallProgressPercent)}٪).`
      : 'بدون برنامه ثبت‌شده برای این روز.',
    `روزهای فعال: ${toPersianDigits(activeDaysCount)}.`,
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
    activeDaysCount,
    overallProgressPercent,
    topSubjects,
    accessibleDescription,
  };
}
