import {
  defaultPreferences,
  emptyBackup,
  taskPriorityFromRaw,
  type BackupPreferences,
  type CompletionMap,
  type DayOverride,
  type ErrorCard,
  type GoalEvent,
  type ItemCompletion,
  type MockResult,
  type RecurrenceRule,
  type StudyItem,
  type StudyPlan,
  type StudySession,
  type Subject,
  type UniversalBackupSnapshot,
} from '../domain/model';

type Dict = Record<string, unknown>;

const isObj = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, fb = ''): string => (typeof v === 'string' ? v : fb);
const num = (v: unknown, fb = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fb);
const bool = (v: unknown, fb = false): boolean => (typeof v === 'boolean' ? v : fb);
const nStr = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const nNum = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function migrateRecurrence(raw: unknown): RecurrenceRule | null {
  if (!isObj(raw)) return null;
  return {
    type: str(raw.type, 'NONE') as RecurrenceRule['type'],
    daysOfWeek: Array.isArray(raw.daysOfWeek) ? raw.daysOfWeek.filter((x): x is number => typeof x === 'number') : [],
    intervalDays: num(raw.intervalDays, 1),
    intervalHours: nNum(raw.intervalHours),
    dayOfMonth: nNum(raw.dayOfMonth),
    endDate: nStr(raw.endDate),
    skippedDates: Array.isArray(raw.skippedDates) ? raw.skippedDates.filter((x): x is string => typeof x === 'string') : [],
  };
}

function migrateMap<T>(raw: unknown, fn: (id: string, v: Dict) => T): Record<string, T> {
  if (!isObj(raw)) return {};
  const out: Record<string, T> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (isObj(value)) out[key] = fn(key, value);
  }
  return out;
}

function migratePreferences(raw: unknown): BackupPreferences | null {
  if (raw === null || raw === undefined) return null;
  if (!isObj(raw)) return null;
  const d = defaultPreferences();
  return {
    darkMode: str(raw.darkMode, d.darkMode) as BackupPreferences['darkMode'],
    oledBlack: bool(raw.oledBlack, d.oledBlack),
    dynamicColor: bool(raw.dynamicColor, d.dynamicColor),
    calmMotion: bool(raw.calmMotion, d.calmMotion),
    accentPreset: str(raw.accentPreset, d.accentPreset),
    soundEffectsEnabled: bool(raw.soundEffectsEnabled, d.soundEffectsEnabled),
    ambientNoiseMode: str(raw.ambientNoiseMode, d.ambientNoiseMode) as BackupPreferences['ambientNoiseMode'],
    finishBellStyle: str(raw.finishBellStyle, d.finishBellStyle) as BackupPreferences['finishBellStyle'],
    floorShieldDefault: bool(raw.floorShieldDefault, d.floorShieldDefault),
    reminderEnabled: bool(raw.reminderEnabled, d.reminderEnabled),
    reminderHour: Math.max(0, Math.min(23, Math.trunc(num(raw.reminderHour, d.reminderHour)))),
    reminderMinute: Math.max(0, Math.min(59, Math.trunc(num(raw.reminderMinute, d.reminderMinute)))),
    enabledOccasionCategories: Array.isArray(raw.enabledOccasionCategories)
      ? [...new Set(raw.enabledOccasionCategories.filter((x): x is string => typeof x === 'string'))]
      : [...d.enabledOccasionCategories],
    reviewBoxEnabled: bool(raw.reviewBoxEnabled, d.reviewBoxEnabled),
    fabOnRight: bool(raw.fabOnRight, d.fabOnRight),
    dailyFocusGoalMinutes: raw.dailyFocusGoalMinutes === undefined || raw.dailyFocusGoalMinutes === null
      ? null
      : num(raw.dailyFocusGoalMinutes, 0),
  };
}

export function migrateBackup(raw: Dict, _fromVersion: number): UniversalBackupSnapshot {
  const base = emptyBackup(num(raw.exportedAt, 0));
  return {
    schemaVersion: 3,
    exportedAt: base.exportedAt,
    subjects: migrateMap<Subject>(raw.subjects, (id, v) => ({
      id: str(v.id, id),
      name: str(v.name),
      colorTokenIndex: num(v.colorTokenIndex, 0),
      iconKey: str(v.iconKey),
      dailyTargetMinutes: nNum(v.dailyTargetMinutes),
      weeklyTargetMinutes: nNum(v.weeklyTargetMinutes),
      sortOrder: num(v.sortOrder, 0),
      isArchived: bool(v.isArchived),
      createdAt: num(v.createdAt, 0),
      updatedAt: num(v.updatedAt, 0),
      deletedAt: nNum(v.deletedAt),
    })),
    studyPlans: migrateMap<StudyPlan>(raw.studyPlans, (id, v) => ({
      id: str(v.id, id),
      title: str(v.title),
      version: num(v.version, 1),
      startDate: str(v.startDate),
      endDate: str(v.endDate),
      dailyCapMinutes: num(v.dailyCapMinutes, 240),
      phases: Array.isArray(v.phases) ? (v.phases as StudyPlan['phases']).map((p) => ({ ...p })) : [],
      isActive: bool(v.isActive),
      createdAt: num(v.createdAt, 0),
      updatedAt: num(v.updatedAt, 0),
      deletedAt: nNum(v.deletedAt),
    })),
    studyItems: migrateMap<StudyItem>(raw.studyItems, (id, v) => ({
      id: str(v.id, id),
      legacyTaskId: nNum(v.legacyTaskId),
      planId: nStr(v.planId),
      phaseId: nStr(v.phaseId),
      subjectId: nStr(v.subjectId),
      title: str(v.title),
      notes: str(v.notes),
      estimatedMinutes: num(v.estimatedMinutes, 25),
      priority: taskPriorityFromRaw(typeof v.priority === 'string' ? v.priority : undefined),
      difficulty: num(v.difficulty, 2),
      scheduledDate: nStr(v.scheduledDate),
      originalDate: nStr(v.originalDate),
      recurrence: migrateRecurrence(v.recurrence),
      deps: Array.isArray(v.deps) ? v.deps.filter((x): x is string => typeof x === 'string') : [],
      tags: Array.isArray(v.tags) ? v.tags.filter((x): x is string => typeof x === 'string') : [],
      sourceNote: str(v.sourceNote),
      status: str(v.status, 'TODO') as StudyItem['status'],
      sortOrder: num(v.sortOrder, 0),
      isArchived: bool(v.isArchived),
      createdAt: num(v.createdAt, 0),
      updatedAt: num(v.updatedAt, 0),
      deletedAt: nNum(v.deletedAt),
      scheduledTime: nStr(v.scheduledTime),
      isReviewItem: bool(v.isReviewItem),
    })),
    itemCompletions: migrateMap<ItemCompletion>(raw.itemCompletions, (key, v) => ({
      itemId: str(v.itemId, key.split('|')[0] ?? ''),
      occurrenceDate: str(v.occurrenceDate, key.split('|')[1] ?? 'ONCE'),
      done: bool(v.done),
      actualMinutes: nNum(v.actualMinutes),
      completedAt: nNum(v.completedAt),
      updatedAt: num(v.updatedAt, 0),
      deletedAt: nNum(v.deletedAt),
    })) as CompletionMap,
    goalEvents: migrateMap<GoalEvent>(raw.goalEvents, (id, v) => ({
      id: str(v.id, id),
      planId: nStr(v.planId),
      subjectId: nStr(v.subjectId),
      title: str(v.title),
      targetDate: str(v.targetDate),
      kind: str(v.kind, 'EXAM') as GoalEvent['kind'],
      isPrimaryCountdown: bool(v.isPrimaryCountdown),
      notes: str(v.notes),
      createdAt: num(v.createdAt, 0),
      updatedAt: num(v.updatedAt, 0),
      deletedAt: nNum(v.deletedAt),
    })),
    dayOverrides: migrateMap<DayOverride>(raw.dayOverrides, (date, v) => ({
      localDate: str(v.localDate, date),
      customCapMinutes: nNum(v.customCapMinutes),
      movedTasks: isObj(v.movedTasks)
        ? Object.fromEntries(Object.entries(v.movedTasks).filter((e): e is [string, string] => typeof e[1] === 'string'))
        : {},
      updatedAt: num(v.updatedAt, 0),
      deletedAt: nNum(v.deletedAt),
    })),
    studySessions: migrateMap<StudySession>(raw.studySessions, (id, v) => ({
      id: str(v.id, id),
      taskId: nNum(v.taskId),
      subject: str(v.subject, 'عمومی'),
      localDate: str(v.localDate),
      durationMinutes: num(v.durationMinutes, 0),
      startedAt: num(v.startedAt, 0),
      endedAt: num(v.endedAt, 0),
      updatedAt: num(v.updatedAt, 0),
      deletedAt: nNum(v.deletedAt),
      itemId: nStr(v.itemId),
    })),
    errorCards: migrateMap<ErrorCard>(raw.errorCards, (id, v) => ({
      id: str(v.id, id),
      subject: str(v.subject, 'عمومی'),
      question: str(v.question),
      note: str(v.note),
      attachmentName: nStr(v.attachmentName),
      easeFactor: num(v.easeFactor, 2.5),
      intervalDays: num(v.intervalDays, 0),
      reps: num(v.reps, 0),
      dueDate: str(v.dueDate),
      updatedAt: num(v.updatedAt, 0),
      deletedAt: nNum(v.deletedAt),
      subjectId: nStr(v.subjectId),
    })),
    mockResults: migrateMap<MockResult>(raw.mockResults, (id, v) => ({
      id: str(v.id, id),
      title: str(v.title),
      localDate: str(v.localDate),
      scorePercent: num(v.scorePercent, 0),
      rank: nNum(v.rank),
      source: str(v.source, 'manual'),
      updatedAt: num(v.updatedAt, 0),
      deletedAt: nNum(v.deletedAt),
    })),
    preferences: migratePreferences(raw.preferences),
  };
}
