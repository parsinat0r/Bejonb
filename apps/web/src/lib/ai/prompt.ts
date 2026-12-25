import type { IsoDate, UniversalBackupSnapshot } from '../domain/model';

export function buildCompactContext(state: UniversalBackupSnapshot, today: IsoDate): string {
  const groups = Object.values(state.subjects)
    .filter((s) => s.deletedAt === null && !s.isArchived)
    .slice(0, 30)
    .map((s) => ({ id: s.id, name: s.name }));

  const tasks = Object.values(state.studyItems)
    .filter((i) => i.deletedAt === null && !i.isArchived)
    .slice(0, 80)
    .map((i) => ({
      id: i.id,
      title: i.title,
      date: i.scheduledDate,
      minutes: i.estimatedMinutes,
      priority: i.priority,
      status: i.status,
    }));

  return JSON.stringify({ today, groups, tasks });
}

export function buildAutonomousPrompt(userInput: string, contextJson: string): string {
  return [
    'تو دستیار برنامه‌ریزی بجنب هستی. فقط یک JSON معتبر برگردان.',
    'ساختار: {"summaryFa":"...","groupsToCreate":[],"tasksToCreate":[],"tasksToUpdate":[],"tasksToDelete":[],"goalsToCreate":[],"flashcardsToCreate":[],"reschedules":[]}',
    `وضعیت فعلی کاربر:\n${contextJson}`,
    `درخواست کاربر:\n${userInput.trim()}`,
  ].join('\n\n');
}
