import type { TaskPriority } from '../domain/model';

export interface ProposedGroup {
  name: string;
  colorTokenIndex?: number;
}

export interface ProposedTask {
  title: string;
  subjectName?: string;
  estimatedMinutes?: number;
  priority?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  recurrenceType?: string;
  daysOfWeek?: number[];
  dayOfMonth?: number;
  notes?: string;
}

export interface ProposedTaskUpdate {
  id: string;
  title?: string;
  estimatedMinutes?: number;
  priority?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  markDone?: boolean;
  notes?: string;
}

export interface ProposedTaskDelete {
  id: string;
  reason?: string;
}

export interface ProposedGoal {
  title: string;
  targetDate: string;
  subjectName?: string;
  notes?: string;
}

export interface ProposedFlashcard {
  subjectName?: string;
  question: string;
  answer: string;
  note?: string;
}

export interface ProposedReschedule {
  id: string;
  targetDate: string;
  reason?: string;
}

export interface AiActionProposal {
  summaryFa: string;
  groupsToCreate: ProposedGroup[];
  tasksToCreate: ProposedTask[];
  tasksToUpdate: ProposedTaskUpdate[];
  tasksToDelete: ProposedTaskDelete[];
  goalsToCreate: ProposedGoal[];
  flashcardsToCreate: ProposedFlashcard[];
  reschedules: ProposedReschedule[];
}

export interface AiError {
  code: 'EMPTY' | 'NO_JSON' | 'MALFORMED_JSON' | 'WRONG_TYPE' | 'NO_ACTIONS' | 'STALE_PLAN' | 'COMMIT_FAILED';
  message: string;
  field?: string;
}

export type AiResult<T> = { ok: true; value: T } | { ok: false; error: AiError };

export type ProposalActionKind =
  | 'createGroup'
  | 'createTask'
  | 'updateTask'
  | 'deleteTask'
  | 'createGoal'
  | 'createFlashcard'
  | 'reschedule';

export interface ProposalRow {
  rowId: string;
  kind: ProposalActionKind;
  status: 'accepted' | 'needsAttention';
  defaultSelected: boolean;
  targetId?: string;
  targetLabel: string;
  detail: string;
  issue?: string;
  implicitGroup?: string;
  normalized?:
    | { kind: 'createGroup'; name: string; colorTokenIndex?: number }
    | { kind: 'createTask'; title: string; subjectName: string; estimatedMinutes: number; priority: TaskPriority; scheduledDate: string | null; scheduledTime: string | null; notes: string }
    | { kind: 'updateTask'; id: string; title?: string; estimatedMinutes?: number; priority?: TaskPriority; scheduledDate?: string; scheduledTime?: string; markDone?: boolean; notes?: string }
    | { kind: 'deleteTask'; id: string }
    | { kind: 'createGoal'; title: string; targetDate: string; subjectName: string; notes: string }
    | { kind: 'createFlashcard'; subjectName: string; question: string; note: string }
    | { kind: 'reschedule'; id: string; targetDate: string };
}

export interface ProposalPlan {
  revision: string;
  today: string;
  summaryFa: string;
  rows: ProposalRow[];
}

export interface ApplyResult {
  createdGroups: number;
  createdTasks: number;
  updatedTasks: number;
  deletedTasks: number;
  createdGoals: number;
  createdCards: number;
  rescheduled: number;
}
