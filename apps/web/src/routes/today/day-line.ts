import { toPersianDigits } from '../../lib/domain/text/digits';

export interface DayLineInput {
  isToday: boolean;
  hour: number;
  pendingP1: number;
  pendingOther: number;
  totalRows: number;
  plannedMinutes: number;
  capMinutes: number | null;
  overdueCount: number;
  groupName?: string;
  shield?: boolean;
  visiblePending?: number;
  visibleTotal?: number;
}

export function greetingForHour(hour: number): string {
  if (hour >= 5 && hour <= 11) return 'صبح بخیر';
  if (hour >= 12 && hour <= 16) return 'ظهر بخیر';
  if (hour >= 17 && hour <= 19) return 'عصر بخیر';
  return 'شب بخیر';
}

export function dayLine(input: DayLineInput): string {
  const { isToday, hour, pendingP1: p, pendingOther: q, totalRows, plannedMinutes: m, capMinutes: c, overdueCount } = input;
  const filtered = Boolean(input.groupName) || Boolean(input.shield);

  if (filtered && totalRows > 0) {
    const vp = input.visiblePending ?? 0;
    const vt = input.visibleTotal ?? 0;
    if (vt === 0) return 'با این فیلتر وظیفه‌ای نمی‌بینی.';
    if (vp === 0) return 'وظایف این فهرست رو انجام دادی.';
    const n = toPersianDigits(vp);
    if (input.groupName && input.shield) return `در ${input.groupName}، ${n} وظیفهٔ ضروری مونده.`;
    if (input.groupName) return `در ${input.groupName}، ${n} وظیفه مونده.`;
    return `${n} وظیفهٔ ضروری مونده.`;
  }

  const work = p > 0 && q > 0
    ? `${toPersianDigits(p)} وظیفهٔ ضروری و ${toPersianDigits(q)} وظیفهٔ دیگه`
    : p > 0
      ? `${toPersianDigits(p)} وظیفهٔ ضروری`
      : `${toPersianDigits(q)} وظیفه`;
  const pendingCount = p + q;

  if (!isToday) {
    if (totalRows === 0) return 'برای این روز چیزی نچیدی.';
    if (pendingCount === 0) return 'همهٔ وظایف این روز رو انجام دادی.';
    return `برای این روز ${work} مونده.`;
  }

  const g = greetingForHour(hour);
  let base: string;
  if (totalRows === 0) base = `${g}، امروز هنوز چیزی توی برنامه‌ت نیست.`;
  else if (pendingCount === 0) base = `${g}، همهٔ وظایف امروز رو انجام دادی. خسته نباشی!`;
  else if (c !== null && m > c) base = `${g}، امروز ${work} داری. ${toPersianDigits(m - c)} دقیقه بیشتر از وقتی که کنار گذاشتی.`;
  else if (pendingCount <= 2 && m <= 60) base = `${g}، امروز سبکه. فقط ${work} مونده.`;
  else base = `${g}، امروز ${work} داری.`;

  return overdueCount > 0 ? `${base} ${toPersianDigits(overdueCount)} وظیفه هم از قبل مونده.` : base;
}
