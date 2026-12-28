export type IsoDate = string;

export type TaskPriority = 'P1' | 'P2' | 'P3' | 'P4';

export type StudyItemStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export type RecurrenceType = 'NONE' | 'DAILY' | 'WEEKDAYS' | 'SPECIFIC_DAYS' | 'WEEKLY' | 'MONTHLY' | 'INTERVAL_DAYS';

export type GoalKind = 'EXAM' | 'MILESTONE' | 'DEADLINE';

export type CompletionMap = Record<string, ItemCompletion>;

export const ONCE = 'ONCE';

export interface RecurrenceRule {
  type: RecurrenceType;
  daysOfWeek: number[];
  intervalDays: number;
  intervalHours: number | null;
  dayOfMonth: number | null;
  endDate: string | null;
  skippedDates: string[];
}

export interface StudyItem {
  id: string;
  legacyTaskId: number | null;
  planId: string | null;
  phaseId: string | null;
  subjectId: string | null;
  title: string;
  notes: string;
  estimatedMinutes: number;
  priority: TaskPriority;
  difficulty: number;
  scheduledDate: string | null;
  originalDate: string | null;
  recurrence: RecurrenceRule | null;
  deps: string[];
  tags: string[];
  sourceNote: string;
  status: StudyItemStatus;
  sortOrder: number;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
  scheduledTime: string | null;
  isReviewItem: boolean;
}

export interface Subject {
  id: string;
  name: string;
  colorTokenIndex: number;
  iconKey: string;
  dailyTargetMinutes: number | null;
  weeklyTargetMinutes: number | null;
  sortOrder: number;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface ItemCompletion {
  itemId: string;
  occurrenceDate: string;
  done: boolean;
  actualMinutes: number | null;
  completedAt: number | null;
  updatedAt: number;
  deletedAt: number | null;
}

export interface GoalEvent {
  id: string;
  planId: string | null;
  subjectId: string | null;
  title: string;
  targetDate: string;
  kind: GoalKind;
  isPrimaryCountdown: boolean;
  notes: string;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface StudyPlan {
  id: string;
  title: string;
  version: number;
  startDate: string;
  endDate: string;
  dailyCapMinutes: number;
  phases: PlanPhase[];
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

export interface PlanPhase {
  id: string;
  title: string;
  startDay: number;
  endDay: number;
}

export interface DayOverride {
  localDate: string;
  customCapMinutes: number | null;
  movedTasks: Record<string, string>;
  updatedAt: number;
  deletedAt: number | null;
}

export interface StudySession {
  id: string;
  taskId: number | null;
  subject: string;
  localDate: string;
  durationMinutes: number;
  startedAt: number;
  endedAt: number;
  updatedAt: number;
  deletedAt: number | null;
  itemId: string | null;
}

export interface ErrorCard {
  id: string;
  subject: string;
  question: string;
  note: string;
  attachmentName: string | null;
  easeFactor: number;
  intervalDays: number;
  reps: number;
  dueDate: string;
  updatedAt: number;
  deletedAt: number | null;
  subjectId: string | null;
}

export type ReviewRating = 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';

export interface MockResult {
  id: string;
  title: string;
  localDate: string;
  scorePercent: number;
  rank: number | null;
  source: string;
  updatedAt: number;
  deletedAt: number | null;
}

export interface BackupPreferences {
  darkMode: 'system' | 'light' | 'dark';
  oledBlack: boolean;
  dynamicColor: boolean;
  calmMotion: boolean;
  accentPreset: string;
  soundEffectsEnabled: boolean;
  ambientNoiseMode: 'off' | 'white' | 'brown' | 'rain' | 'wind';
  finishBellStyle: 'chime' | 'bell' | 'ping';
  floorShieldDefault: boolean;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  enabledOccasionCategories: string[];
  reviewBoxEnabled: boolean;
  fabOnRight: boolean;
  dailyFocusGoalMinutes: number | null;
}

export type UniversalPreferences = BackupPreferences;

export interface UniversalBackupSnapshot {
  schemaVersion: 3;
  exportedAt: number;
  subjects: Record<string, Subject>;
  studyPlans: Record<string, StudyPlan>;
  studyItems: Record<string, StudyItem>;
  itemCompletions: CompletionMap;
  goalEvents: Record<string, GoalEvent>;
  dayOverrides: Record<string, DayOverride>;
  studySessions: Record<string, StudySession>;
  errorCards: Record<string, ErrorCard>;
  mockResults: Record<string, MockResult>;
  preferences: BackupPreferences | null;
}

// UniversalModels.kt accepts legacy priority spellings through its string serializer.
export function taskPriorityFromRaw(raw: string | null | undefined): TaskPriority {
  switch (raw?.trim().toUpperCase()) {
    case 'P1':
    case 'ESSENTIAL':
    case 'FLOOR':
    case 'URGENT':
    case '1':
      return 'P1';
    case 'P2':
    case 'HIGH':
    case '2':
      return 'P2';
    case 'P3':
    case 'MEDIUM':
    case '3':
      return 'P3';
    default:
      // P4 and all its legacy aliases use the same fallback as unknown values.
      return 'P4';
  }
}

export function createStudyItem(
  input: Pick<StudyItem, 'id' | 'title'> & Partial<Omit<StudyItem, 'id' | 'title'>>,
): StudyItem {
  return {
    id: input.id,
    legacyTaskId: input.legacyTaskId ?? null,
    planId: input.planId ?? null,
    phaseId: input.phaseId ?? null,
    subjectId: input.subjectId ?? null,
    title: input.title,
    notes: input.notes ?? '',
    estimatedMinutes: input.estimatedMinutes ?? 25,
    priority: input.priority ?? 'P4',
    difficulty: input.difficulty ?? 2,
    scheduledDate: input.scheduledDate ?? null,
    originalDate: input.originalDate ?? null,
    recurrence: input.recurrence ?? null,
    deps: input.deps ?? [],
    tags: input.tags ?? [],
    sourceNote: input.sourceNote ?? '',
    status: input.status ?? 'TODO',
    sortOrder: input.sortOrder ?? 0,
    isArchived: input.isArchived ?? false,
    createdAt: input.createdAt ?? 0,
    updatedAt: input.updatedAt ?? 0,
    deletedAt: input.deletedAt ?? null,
    scheduledTime: input.scheduledTime ?? null,
    isReviewItem: input.isReviewItem ?? false,
  };
}

export function defaultPreferences(): BackupPreferences {
  return {
    darkMode: 'system',
    oledBlack: false,
    dynamicColor: false,
    calmMotion: false,
    accentPreset: 'lavender',
    soundEffectsEnabled: true,
    ambientNoiseMode: 'off',
    finishBellStyle: 'chime',
    floorShieldDefault: false,
    reminderEnabled: false,
    reminderHour: 21,
    reminderMinute: 0,
    enabledOccasionCategories: [],
    reviewBoxEnabled: false,
    fabOnRight: true,
    dailyFocusGoalMinutes: null,
  };
}

export function firstRunPreferences(): BackupPreferences {
  return {
    ...defaultPreferences(),
    accentPreset: 'bejonb',
    dailyFocusGoalMinutes: 0,
    enabledOccasionCategories: [
      'IRAN_NATIONAL_ANCIENT',
      'RELIGIOUS',
      'WORLD_FAMOUS',
      'ON_THIS_DAY_BIO',
    ],
  };
}

export function emptyBackup(now = Date.now()): UniversalBackupSnapshot {
  return {
    schemaVersion: 3,
    exportedAt: now,
    subjects: {},
    studyPlans: {},
    studyItems: {},
    itemCompletions: {},
    goalEvents: {},
    dayOverrides: {},
    studySessions: {},
    errorCards: {},
    mockResults: {},
    preferences: null,
  };
}

export function newId(
  prefix: 'item' | 'rev' | 'grp' | 'sub' | 'goal' | 'plan' | 'sess' | 'mock' | 'focus',
): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function completionKey(itemId: string, recurring: boolean, date: IsoDate): string {
  return `${itemId}|${recurring ? date : ONCE}`;
}
