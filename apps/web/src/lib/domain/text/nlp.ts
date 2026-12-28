// Parsing rules and precedence follow PersianTaskNlpParser.kt at 2b6c62a.
import { addDays, formatIsoDate, gregorianParts, weekdayIso } from '../date/gregorian';
import { jalaliParts, jalaliToIso, monthLength } from '../date/jalali';
import type { IsoDate, RecurrenceRule, TaskPriority } from '../model';

export interface ParsedTaskInput {
  cleanTitle: string;
  scheduledDate: IsoDate | null;
  scheduledTime: string | null;
  estimatedMinutes: number | null;
  priority: TaskPriority | null;
  recurrence: RecurrenceRule | null;
}

type Fields = Omit<ParsedTaskInput, 'cleanTitle'>;
type ParseState = Fields & { working: string; today: IsoDate };

const raw = String.raw;
const WEEKDAYS = [
  [6, 'شنبه'],
  [7, raw`یک[\s\u200c]*شنبه`],
  [1, raw`دو[\s\u200c]*شنبه`],
  [2, raw`سه[\s\u200c]*شنبه`],
  [3, raw`چهار[\s\u200c]*شنبه`],
  [4, raw`پنج[\s\u200c]*شنبه`],
  [5, 'جمعه'],
] as const;
const MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];
const WORD_NUMBERS = new Map([
  ['یک', 1], ['یه', 1], ['اول', 1], ['نخست', 1],
  ['دو', 2], ['دوم', 2], ['سه', 3], ['سوم', 3],
  ['چهار', 4], ['چهارم', 4], ['پنج', 5], ['پنجم', 5],
  ['شش', 6], ['شیش', 6], ['ششم', 6], ['هفت', 7], ['هفتم', 7],
  ['هشت', 8], ['هشتم', 8], ['نه', 9], ['نهم', 9], ['ده', 10], ['دهم', 10],
  ['یازده', 11], ['یازدهم', 11], ['دوازده', 12], ['دوازدهم', 12],
  ['پانزده', 15], ['پونزده', 15], ['بیست', 20], ['بیست و پنج', 25],
  ['سی', 30], ['چهل', 40], ['چهل و پنج', 45], ['پنجاه', 50], ['شصت', 60],
]);
const NUMBER = raw`\d+|بیست\s+و\s+پنج|چهل\s+و\s+پنج|یک|یه|دو|سه|چهار|پنج|شش|شیش|هفت|هشت|نه|ده|یازده|دوازده|پانزده|پونزده|بیست|سی|چهل|پنجاه|شصت`;
const PERIOD = raw`صبح\s*زود|صبح|بامداد|ظهر|بعد[\s\u200c]*از[\s\u200c]*ظهر|عصر|غروب|نصف[\s\u200c]*شب|نیمه[\s\u200c]*شب|آخر[\s\u200c]*شب|شب`;

// Java's regex whitespace is ASCII by default. Keep the same token boundaries.
const SPACE = raw` \t\n\x0b\f\r`;
function regex(source: string, flags = 'u'): RegExp {
  return new RegExp(source.replaceAll(raw`[\s`, `[${SPACE}`).replaceAll(raw`\s`, `[${SPACE}]`), flags);
}

function bounded(source: string, flags = 'u'): RegExp {
  return regex(`(?<![^${SPACE}])(?:${source})(?![^${SPACE}])`, flags);
}

function removeFirst(state: ParseState, match: RegExpExecArray): void {
  state.working = state.working.slice(0, match.index) + ' ' + state.working.slice(match.index + match[0].length);
}

function removeAll(input: string, pattern: RegExp): string {
  return input.replace(new RegExp(pattern.source, pattern.flags + 'g'), ' ');
}

function parseNumber(token = ''): number | null {
  const normalized = token.trim().replace(/[ \t\n\x0b\f\r]+/g, ' ');
  const number = Number(normalized);
  if (/^\d+$/.test(normalized) && number <= 2_147_483_647) return number;
  return WORD_NUMBERS.get(normalized) ?? null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeInput(input: string): string {
  return input.replace(/[۰-۹٠-٩يك]/g, (char) => {
    if (char === 'ي') return 'ی';
    if (char === 'ك') return 'ک';
    return String(char.charCodeAt(0) - (char >= '۰' ? 0x06f0 : 0x0660));
  });
}

function cleanTitle(input: string): string {
  const trimEdges = /^[ ،\-·:؛]+|[ ،\-·:؛]+$/g;
  const glue = /^(?:در|برای|تا|از|به|روی|و)[ \t\n\x0b\f\r]+|[ \t\n\x0b\f\r]+(?:در|برای|تا|از|به|روی|و)$/g;
  let title = input.replace(/[ \t\n\x0b\f\r]{2,}/g, ' ').replace(trimEdges, '');
  for (let pass = 0; pass < 2; pass++) title = title.replace(glue, '').replace(trimEdges, '');
  return title;
}

const everyMonth = bounded(raw`هر\s*ماه|ماهانه|ماهیانه`);
const firstOfMonth = bounded(raw`اول\s*هر\s*ماه`);
const endOfMonth = bounded(raw`(?:آخر|اواخر)\s*هر\s*ماه`);
const monthlyDay = bounded(raw`(${NUMBER})\s*(?:ام|م|مین)?\s*هر\s*ماه`);
const everyNHours = bounded(raw`هر\s*(${NUMBER})\s*ساعت(?:\s*(?:یک|یه)\s*بار)?`);
const everyOtherDay = bounded(raw`(?:یک|یه)\s*روز\s*در\s*(?:میان|میون)`);
const everyNWeeks = bounded(raw`هر\s*(${NUMBER})\s*هفته(?:\s*(?:یک|یه)\s*بار)?|(${NUMBER})\s*هفته\s*(?:یک|یه)\s*بار`);
const everyNDays = bounded(raw`هر\s*(${NUMBER})\s*روز(?:\s*(?:یک|یه)\s*بار)?`);

const allWeekdays = WEEKDAYS.map(([, pattern]) => `(?:${pattern})`).join('|');
const pluralOrEveryWeekday = bounded(raw`هر\s*(?:${allWeekdays})|(?:${allWeekdays})[\s\u200c]*ها`);
const multiWeekday = bounded(raw`(?:هر\s*)?(?:${allWeekdays})(?:[\s\u200c]*ها)?(?:\s*(?:و|،)\s*(?:هر\s*)?(?:${allWeekdays})(?:[\s\u200c]*ها)?)+`);
const weekdaysLongestFirst = [...WEEKDAYS]
  .sort(([, a], [, b]) => b.length - a.length)
  .map(([day, pattern]) => [day, regex(raw`(?<![\p{L}\u200c])(?:${pattern})(?![\p{L}])`)] as const);

const simpleRecurrences: readonly [pattern: RegExp, type: RecurrenceRule['type'], days?: readonly number[], matchWeekday?: boolean][] = [
  [bounded(raw`(?:روزهای|روزای)\s*زوج`), 'SPECIFIC_DAYS', [6, 1, 3]],
  [bounded(raw`(?:روزهای|روزای)\s*فرد`), 'SPECIFIC_DAYS', [7, 2, 4]],
  [bounded(raw`آخر\s*هفته[\s\u200c]*ها`), 'SPECIFIC_DAYS', [4, 5], true],
  [bounded(raw`روزهای\s*(?:هفته|کاری)|شنبه\s*تا\s*چهار[\s\u200c]*شنبه`), 'WEEKDAYS'],
  [bounded(raw`هر\s*روز|روزانه`), 'DAILY'],
  [bounded(raw`هر\s*هفته|هفتگی`), 'WEEKLY'],
];

type RecurrenceFields = Pick<RecurrenceRule, 'type'> &
  Partial<Pick<RecurrenceRule, 'daysOfWeek' | 'intervalDays' | 'intervalHours' | 'dayOfMonth'>>;

function setRecurrence(
  state: ParseState,
  { type, daysOfWeek = [], intervalDays = 1, intervalHours = null, dayOfMonth = null }: RecurrenceFields,
  date = state.today,
): void {
  state.recurrence = { type, daysOfWeek, intervalDays, intervalHours, dayOfMonth, endDate: null, skippedDates: [] };
  state.scheduledDate = date;
}

function nextMatchingWeekday(today: IsoDate, days: readonly number[]): IsoDate {
  const weekday = weekdayIso(today);
  return addDays(today, Math.min(...days.map((day) => (day - weekday + 7) % 7)));
}

function nextJalaliDayOfMonth(today: IsoDate, target: number): IsoDate {
  for (let offset = 0; offset <= 35; offset++) {
    const date = addDays(today, offset);
    const { year, month, day } = jalaliParts(date);
    if (day === Math.min(target, monthLength(year, month))) return date;
  }
  return today;
}

function extractRecurrence(state: ParseState): void {
  for (const [pattern, dayOfMonth] of [[firstOfMonth, 1], [endOfMonth, 31]] as const) {
    if (!pattern.test(state.working)) continue;
    setRecurrence(state, { type: 'MONTHLY', dayOfMonth }, nextJalaliDayOfMonth(state.today, dayOfMonth));
    state.working = removeAll(state.working, pattern);
    return;
  }
  const monthMatch = monthlyDay.exec(state.working);
  const dayOfMonth = parseNumber(monthMatch?.[1]);
  if (monthMatch && dayOfMonth !== null && dayOfMonth >= 1 && dayOfMonth <= 31) {
    setRecurrence(state, { type: 'MONTHLY', dayOfMonth }, nextJalaliDayOfMonth(state.today, dayOfMonth));
    removeFirst(state, monthMatch);
    return;
  }
  // An invalid named day occupies Android's monthly-day branch.
  if (!monthMatch && everyMonth.test(state.working)) {
    setRecurrence(state, { type: 'MONTHLY', dayOfMonth: jalaliParts(state.today).day });
    state.working = removeAll(state.working, everyMonth);
    return;
  }

  const hourly = everyNHours.exec(state.working);
  if (hourly) {
    setRecurrence(state, { type: 'DAILY', intervalHours: clamp(parseNumber(hourly[1]) ?? 4, 1, 24) });
    removeFirst(state, hourly);
    return;
  }
  if (everyOtherDay.test(state.working)) {
    setRecurrence(state, { type: 'INTERVAL_DAYS', intervalDays: 2 });
    state.working = removeAll(state.working, everyOtherDay);
    return;
  }
  const weekly = everyNWeeks.exec(state.working);
  if (weekly) {
    const weeks = clamp(parseNumber(weekly[1] ?? weekly[2]) ?? 2, 1, 12);
    setRecurrence(state, weeks === 1 ? { type: 'WEEKLY' } : { type: 'INTERVAL_DAYS', intervalDays: weeks * 7 });
    removeFirst(state, weekly);
    return;
  }
  const daily = everyNDays.exec(state.working);
  if (daily) {
    setRecurrence(state, { type: 'INTERVAL_DAYS', intervalDays: clamp(parseNumber(daily[1]) ?? 2, 2, 60) });
    removeFirst(state, daily);
    return;
  }

  for (const pattern of [multiWeekday, pluralOrEveryWeekday]) {
    const match = pattern.exec(state.working);
    if (!match) continue;
    const daysOfWeek = [];
    let remaining = match[0];
    for (const [day, weekday] of weekdaysLongestFirst) {
      if (!weekday.test(remaining)) continue;
      daysOfWeek.push(day);
      remaining = removeAll(remaining, weekday);
    }
    if (daysOfWeek.length === 0) continue;
    setRecurrence(state, { type: 'SPECIFIC_DAYS', daysOfWeek }, nextMatchingWeekday(state.today, daysOfWeek));
    removeFirst(state, match);
    return;
  }

  for (const [pattern, type, days = [], matchWeekday = false] of simpleRecurrences) {
    if (!pattern.test(state.working)) continue;
    const date = matchWeekday ? nextMatchingWeekday(state.today, days) : state.today;
    setRecurrence(state, { type, daysOfWeek: [...days] }, date);
    state.working = removeAll(state.working, pattern);
    return;
  }
}

const afterEvery = regex(raw`(?:^|\s)هر\s+$`);
const compoundDuration = bounded(raw`(${NUMBER})\s*ساعت\s*(?:و|،)?\s*(${NUMBER}|نیم|ربع)\s*(?:دقیقه|مین)?`, 'gu');
const wholeHours = bounded(raw`(${NUMBER})\s*ساعت`, 'gu');
const fractionalHours = [
  [bounded(raw`سه\s*ربع\s*ساعت`), 45],
  [bounded(raw`نیم\s*ساعت`), 30],
  [bounded(raw`(?:یک|یه)?\s*ربع\s*ساعت`), 15],
] as const;
const shortHours = bounded(raw`(\d+(?:\.\d+)?)\s*(?:h|hr|hrs)`, 'i');
const longMinutes = bounded(raw`(${NUMBER})\s*(?:دقیقه|مین)`);
const shortMinutes = bounded(raw`(\d{1,3})\s*(?:m|min)`, 'i');

function minutesAndRemove(state: ParseState, minutes: number, match: RegExpExecArray): void {
  state.estimatedMinutes = minutes;
  removeFirst(state, match);
}

function parseClockMinutes(token?: string): number {
  if (token === 'نیم') return 30;
  if (token === 'ربع') return 15;
  return parseNumber(token) ?? 0;
}

function extractDuration(state: ParseState): void {
  for (const match of state.working.matchAll(compoundDuration)) {
    if (afterEvery.test(state.working.slice(0, match.index))) continue;
    const hours = parseNumber(match[1]) ?? 1;
    const total = (Math.imul(hours, 60) + parseClockMinutes(match[2])) | 0;
    minutesAndRemove(state, clamp(total, 5, 360), match);
    return;
  }
  for (const [pattern, minutes] of fractionalHours) {
    if (!pattern.test(state.working)) continue;
    state.estimatedMinutes = minutes;
    state.working = removeAll(state.working, pattern);
    return;
  }
  for (const match of state.working.matchAll(wholeHours)) {
    if (afterEvery.test(state.working.slice(0, match.index))) continue;
    minutesAndRemove(state, clamp(Math.imul(parseNumber(match[1]) ?? 1, 60), 5, 360), match);
    return;
  }
  const compact = shortHours.exec(state.working);
  const hours = Number(compact?.[1]);
  if (compact && hours >= 0.25 && hours <= 6) {
    minutesAndRemove(state, Math.trunc(hours * 60), compact);
    return;
  }
  for (const pattern of [longMinutes, shortMinutes]) {
    const match = pattern.exec(state.working);
    const minutes = parseNumber(match?.[1]);
    if (match && minutes !== null && minutes >= 5 && minutes <= 360) {
      minutesAndRemove(state, minutes, match);
      return;
    }
  }
}

const toHour = bounded(raw`(?:(?:یک|یه)\s*ربع|(${NUMBER})\s*(?:دقیقه|مین)?)\s*به\s*(${NUMBER})(?:\s*(${PERIOD}))?`);
const hourMinutes = raw`(?::(\d{2})|\s*و\s*(نیم|ربع|${NUMBER})(?:\s*(?:دقیقه|مین))?)?`;
const explicitHour = bounded(raw`(?:ساعت|س)\s*(${NUMBER})${hourMinutes}(?:\s*(${PERIOD}))?`);
const periodHour = bounded(raw`(${NUMBER})${hourMinutes}\s*(${PERIOD})`);
const colonTime = bounded(raw`([01]?\d|2[0-3]):([0-5]\d)`);

function hourForPeriod(hour: number, token = ''): number {
  const period = token.replace(/[ \t\n\x0b\f\r\u200c]+/g, '');
  if (period.includes('صبح') || period.includes('بامداد')) return hour === 12 ? 0 : hour;
  if (period.includes('ظهر') && !period.includes('بعد')) return hour >= 1 && hour < 7 ? hour + 12 : hour;
  if (period.includes('نصفشب') || period.includes('نیمهشب')) return hour === 12 ? 0 : hour;
  if (['عصر', 'بعدازظهر', 'غروب', 'شب'].some((part) => period.includes(part))) {
    return hour >= 1 && hour <= 11 ? hour + 12 : hour;
  }
  return hour;
}

function timeAndRemove(state: ParseState, hour: number, minute: number, match: RegExpExecArray): void {
  state.scheduledTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  removeFirst(state, match);
}

function extractTime(state: ParseState): void {
  const before = toHour.exec(state.working);
  if (before) {
    const minus = before[1] === undefined ? 15 : parseNumber(before[1]) ?? 0;
    const baseHour = parseNumber(before[2]) ?? -1;
    if (baseHour >= 1 && baseHour <= 23 && minus >= 1 && minus <= 59) {
      timeAndRemove(state, (hourForPeriod(baseHour, before[3]) + 23) % 24, 60 - minus, before);
      return;
    }
  }

  const match = explicitHour.exec(state.working) ?? periodHour.exec(state.working);
  if (match) {
    const hour = parseNumber(match[1]) ?? -1;
    const minute = match[2] ? Number(match[2]) : parseClockMinutes(match[3]);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      timeAndRemove(state, hourForPeriod(hour, match[4]), minute, match);
      return;
    }
  }

  const clock = colonTime.exec(state.working);
  if (clock) timeAndRemove(state, Number(clock[1]), Number(clock[2]), clock);
}

const fullNumericJalali = bounded(raw`(14\d{2}|13\d{2})[/\-](\d{1,2})[/\-](\d{1,2})`);
const shortNumericJalali = bounded(raw`(\d{1,2})/(\d{1,2})`);
const namedJalali = bounded(raw`(آخر|${NUMBER})\s*(?:ام|م|مین)?\s*(${MONTHS.join('|')})(?:[\s\u200c]*ماه)?(?:\s*(14\d{2}|13\d{2}))?`);
const relativeOffset = raw`\s*(?:دیگه|دیگر|بعد|آینده)`;
const relativeDates = [
  [bounded(raw`(${NUMBER})\s*روز${relativeOffset}`), 365, addDays],
  [bounded(raw`(${NUMBER})\s*هفته${relativeOffset}`), 52, (today: IsoDate, weeks: number) => addDays(today, weeks * 7)],
  [bounded(raw`(${NUMBER})\s*ماه${relativeOffset}`), 12, addGregorianMonths],
] as const;
const simpleDates: readonly [RegExp, (today: IsoDate) => IsoDate, string?][] = [
  [bounded(raw`پس[\s\u200c]*فردا`), (today) => addDays(today, 2)],
  [bounded('فردا'), (today) => addDays(today, 1)],
  [bounded('امشب'), (today) => today, '21:00'],
  [bounded('امروز'), (today) => today],
  [bounded(raw`آخر\s*هفته`), (today) => nextMatchingWeekday(today, [4])],
  [bounded(raw`آخر\s*ماه`), (today) => {
    const { year, month } = jalaliParts(today);
    return jalaliToIso(year, month, monthLength(year, month));
  }],
  [bounded(raw`هفته[\s\u200c]*(?:آینده|بعد)`), (today) => addDays(today, 7)],
  [bounded(raw`ماه[\s\u200c]*(?:آینده|بعد)`), (today) => {
    const { year, month } = jalaliParts(today);
    return month === 12 ? jalaliToIso(year + 1, 1, 1) : jalaliToIso(year, month + 1, 1);
  }],
];
const singleWeekdays = WEEKDAYS.map(([day, pattern]) => [
  day, bounded(raw`(?:(همین|این)\s+)?(${pattern})(?:\s+(آینده|بعدی|بعد|هفته\s*بعد))?`),
] as const);

function addGregorianMonths(today: IsoDate, months: number): IsoDate {
  const { year, month, day } = gregorianParts(today);
  const target = new Date(0);
  target.setUTCFullYear(year, month + months, 0);
  return formatIsoDate({
    year: target.getUTCFullYear(), month: target.getUTCMonth() + 1, day: Math.min(day, target.getUTCDate()),
  });
}

function clampedJalaliDate(year: number, month: number, day: number): IsoDate {
  return jalaliToIso(year, month, Math.min(day, monthLength(year, month)));
}

function nextJalaliDate(today: IsoDate, month: number, day: number): IsoDate {
  const { year } = jalaliParts(today);
  const candidate = clampedJalaliDate(year, month, day);
  return candidate >= today ? candidate : clampedJalaliDate(year + 1, month, day);
}

function dateAndRemove(state: ParseState, date: IsoDate, match: RegExpExecArray): void {
  state.scheduledDate = date;
  removeFirst(state, match);
}

function extractDate(state: ParseState): void {
  const { today, working } = state;
  const full = fullNumericJalali.exec(working);
  if (full) {
    const year = Number(full[1]);
    const month = Number(full[2]);
    const day = Number(full[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= monthLength(year, month)) {
      dateAndRemove(state, jalaliToIso(year, month, day), full);
      return;
    }
  }

  const short = shortNumericJalali.exec(working);
  if (short) {
    const month = Number(short[1]);
    const day = Number(short[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      dateAndRemove(state, nextJalaliDate(today, month, day), short);
      return;
    }
  }

  const named = namedJalali.exec(working);
  if (named) {
    const month = MONTHS.indexOf(named[2]!) + 1;
    const year = named[3] ? Number(named[3]) : null;
    const day = named[1] === 'آخر'
      ? monthLength(year ?? jalaliParts(today).year, month)
      : parseNumber(named[1]);
    if (day !== null && day >= 1 && day <= 31) {
      const date = year === null ? nextJalaliDate(today, month, day) : clampedJalaliDate(year, month, day);
      dateAndRemove(state, date, named);
      return;
    }
  }

  for (const [pattern, max, offsetDate] of relativeDates) {
    const match = pattern.exec(working);
    if (!match) continue;
    dateAndRemove(state, offsetDate(today, clamp(parseNumber(match[1]) ?? 1, 1, max)), match);
    return;
  }

  for (const [pattern, getDate, time] of simpleDates) {
    if (!pattern.test(working)) continue;
    state.scheduledDate = getDate(today);
    state.scheduledTime ??= time ?? null;
    state.working = removeAll(working, pattern);
    return;
  }

  for (const [day, pattern] of singleWeekdays) {
    const match = pattern.exec(working);
    if (!match) continue;
    const next = nextMatchingWeekday(today, [day]);
    const qualifier = match[3];
    const date = qualifier && (next === today || qualifier.includes('هفته')) ? addDays(next, 7) : next;
    dateAndRemove(state, date, match);
    return;
  }
}

const fuzzyTimes = [
  [bounded(raw`صبح\s*زود|اول\s*صبح|کله\s*سحر`), '06:30'],
  [bounded('بامداد'), '05:30'],
  [bounded('صبح'), '08:00'],
  [bounded(raw`سر\s*ظهر`), '12:00'],
  [bounded('ظهر'), '12:30'],
  [bounded(raw`بعد[\s\u200c]*از[\s\u200c]*ظهر|عصر`), '17:00'],
  [bounded('غروب'), '18:30'],
  [bounded(raw`نصف[\s\u200c]*شب|نیمه[\s\u200c]*شب`), '00:00'],
  [bounded(raw`آخر[\s\u200c]*شب`), '22:30'],
  [bounded('شب'), '21:00'],
] as const;

function extractFuzzyTimeOfDay(state: ParseState): void {
  for (const [pattern, time] of fuzzyTimes) {
    if (!pattern.test(state.working)) continue;
    state.scheduledTime ??= time;
    state.working = removeAll(state.working, pattern);
  }
}

const priorities: readonly [RegExp, TaskPriority][] = [
  [bounded(raw`فوری|خیلی\s*مهم|حیاتی|الزامی|حتما|حتماً|واجب|p1|!1|!!`, 'i'), 'P1'],
  [bounded(raw`ضروری|مهم|اولویت\s*بالا|p2|!2`, 'i'), 'P2'],
  [bounded('متوسط|p3|!3', 'i'), 'P3'],
  [bounded(raw`اختیاری|اگه\s*شد|اگر\s*شد|فرعی|بونوس|کم[\s\u200c]*اهمیت|p4|!4`, 'i'), 'P4'],
];

function extractPriority(state: ParseState): void {
  for (const [pattern, priority] of priorities) {
    if (!pattern.test(state.working)) continue;
    state.priority = priority;
    state.working = removeAll(state.working, pattern);
    return;
  }
}

export function parseTask(rawInput: string, today: IsoDate): ParsedTaskInput {
  const trimmed = rawInput.replace(/^[\p{Z}\t-\r\x1c-\x1f]+|[\p{Z}\t-\r\x1c-\x1f]+$/gu, '');
  const state: ParseState = {
    working: normalizeInput(trimmed), today, scheduledDate: null, scheduledTime: null,
    estimatedMinutes: null, priority: null, recurrence: null,
  };
  extractRecurrence(state);
  extractDuration(state);
  extractTime(state);
  extractDate(state);
  extractFuzzyTimeOfDay(state);
  extractPriority(state);
  const { working, scheduledDate, scheduledTime, estimatedMinutes, priority, recurrence } = state;
  const hasExtraction = scheduledDate !== null || scheduledTime !== null ||
    estimatedMinutes !== null || priority !== null || recurrence !== null;
  return {
    cleanTitle: (hasExtraction && cleanTitle(working)) || trimmed,
    scheduledDate, scheduledTime, estimatedMinutes, priority, recurrence,
  };
}
