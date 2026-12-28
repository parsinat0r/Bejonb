import { createStudyItem, type DayOverride, type ItemCompletion, type StudyItem, type StudyPlan } from '../../src/lib/domain/model';
import type { PlanProjectionInput } from '../../src/lib/domain/engine/plan-projection';

export const today = '2026-12-15';
export const yesterday = '2026-12-14';
export const tomorrow = '2026-12-16';
export const item = (id: string, patch: Partial<StudyItem> = {}) =>
  createStudyItem({ id, title: id, scheduledDate: today, ...patch });
export const daily = { type: 'DAILY' as const, daysOfWeek: [], intervalDays: 1, intervalHours: null, dayOfMonth: null, endDate: null, skippedDates: [] };
export const plan: StudyPlan = {
  id: 'plan', title: 'Plan', version: 1, startDate: yesterday, endDate: tomorrow, dailyCapMinutes: 90,
  phases: [{ id: 'phase', title: 'Phase', startDay: 1, endDay: 3 }], isActive: true, createdAt: 0, updatedAt: 0, deletedAt: null,
};
export function override(localDate: string, changes: Partial<DayOverride> = {}): DayOverride {
  return { localDate, customCapMinutes: null, movedTasks: {}, updatedAt: 0, deletedAt: null, ...changes };
}
export function completion(itemId: string, occurrenceDate: string, changes: Partial<ItemCompletion> = {}): ItemCompletion {
  return { itemId, occurrenceDate, done: true, actualMinutes: null, completedAt: 0, updatedAt: 0, deletedAt: null, ...changes };
}
export function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
export function input(overrides: Partial<PlanProjectionInput> = {}): PlanProjectionInput {
  return freeze({ plan: null, items: [], completions: {}, overrides: [], today, ...overrides });
}
