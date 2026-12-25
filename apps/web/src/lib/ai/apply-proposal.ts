import { createStudyItem, type Subject, type UniversalBackupSnapshot } from '../domain/model';
import type { AiResult, ApplyResult, ProposalPlan } from './types';

export interface ProposalStore {
  revision(): string;
  snapshot(): UniversalBackupSnapshot;
  commit(next: UniversalBackupSnapshot): Promise<void>;
}

export async function applyApprovedProposal(
  plan: ProposalPlan,
  selectedIds: ReadonlySet<string>,
  store: ProposalStore,
  now = Date.now(),
): Promise<AiResult<ApplyResult>> {
  if (store.revision() !== plan.revision) {
    return { ok: false, error: { code: 'STALE_PLAN', message: 'اطلاعات تغییر کرده‌اند. دوباره پیشنهاد رو بررسی کن.' } };
  }

  const next = structuredClone(store.snapshot());
  const counts: ApplyResult = {
    createdGroups: 0,
    createdTasks: 0,
    updatedTasks: 0,
    deletedTasks: 0,
    createdGoals: 0,
    createdCards: 0,
    rescheduled: 0,
  };

  const selected = plan.rows.filter((r) => r.status === 'accepted' && r.normalized && selectedIds.has(r.rowId));

  const resolveOrCreateGroup = (rawName: string, suppliedColor?: number): string => {
    const name = rawName.trim();
    const existing = Object.values(next.subjects).find(
      (s) => s.deletedAt === null && s.name.trim().toLowerCase() === name.toLowerCase(),
    );
    if (existing) return existing.id;
    const activeCount = Object.values(next.subjects).filter((s) => s.deletedAt === null).length;
    const id = `grp-${crypto.randomUUID()}`;
    const subject: Subject = {
      id,
      name,
      colorTokenIndex: (suppliedColor ?? activeCount) % 5,
      iconKey: 'book',
      dailyTargetMinutes: null,
      weeklyTargetMinutes: null,
      sortOrder: activeCount,
      isArchived: false,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    next.subjects[id] = subject;
    counts.createdGroups += 1;
    return id;
  };

  // Fixed Android order: groups, created tasks, updated tasks, deleted tasks, goals, flashcards, reschedules.
  for (const row of selected) {
    if (row.normalized?.kind === 'createGroup') {
      resolveOrCreateGroup(row.normalized.name, row.normalized.colorTokenIndex);
    }
  }
  for (const row of selected) {
    const n = row.normalized;
    if (n?.kind !== 'createTask') continue;
    const subjectId = n.subjectName !== 'عمومی' ? resolveOrCreateGroup(n.subjectName) : null;
    const id = `ai-${crypto.randomUUID()}`;
    next.studyItems[id] = createStudyItem({
      id,
      subjectId,
      title: n.title,
      estimatedMinutes: n.estimatedMinutes,
      priority: n.priority,
      scheduledDate: n.scheduledDate,
      originalDate: n.scheduledDate,
      scheduledTime: n.scheduledTime,
      notes: n.notes,
      createdAt: now,
      updatedAt: now,
    });
    counts.createdTasks += 1;
  }
  for (const row of selected) {
    const n = row.normalized;
    if (n?.kind !== 'updateTask') continue;
    const item = next.studyItems[n.id];
    if (!item || item.deletedAt !== null) continue;
    next.studyItems[n.id] = {
      ...item,
      ...(n.title !== undefined ? { title: n.title } : {}),
      ...(n.estimatedMinutes !== undefined ? { estimatedMinutes: n.estimatedMinutes } : {}),
      ...(n.priority !== undefined ? { priority: n.priority } : {}),
      ...(n.scheduledDate !== undefined ? { scheduledDate: n.scheduledDate } : {}),
      ...(n.scheduledTime !== undefined ? { scheduledTime: n.scheduledTime } : {}),
      ...(n.markDone !== undefined ? { status: n.markDone ? 'DONE' : 'TODO' } : {}),
      ...(n.notes !== undefined ? { notes: n.notes } : {}),
      updatedAt: now,
    };
    counts.updatedTasks += 1;
  }
  for (const row of selected) {
    const n = row.normalized;
    if (n?.kind !== 'deleteTask') continue;
    const item = next.studyItems[n.id];
    if (!item || item.deletedAt !== null) continue;
    next.studyItems[n.id] = { ...item, deletedAt: now, updatedAt: now };
    counts.deletedTasks += 1;
  }
  for (const row of selected) {
    const n = row.normalized;
    if (n?.kind !== 'createGoal') continue;
    const subjectId = n.subjectName ? resolveOrCreateGroup(n.subjectName) : null;
    const id = `goal-${crypto.randomUUID()}`;
    next.goalEvents[id] = {
      id, planId: null, subjectId, title: n.title, targetDate: n.targetDate,
      kind: 'EXAM', isPrimaryCountdown: false, notes: n.notes,
      createdAt: now, updatedAt: now, deletedAt: null,
    };
    counts.createdGoals += 1;
  }
  for (const row of selected) {
    const n = row.normalized;
    if (n?.kind !== 'createFlashcard') continue;
    const subjectId = n.subjectName !== 'عمومی' ? resolveOrCreateGroup(n.subjectName) : null;
    const id = `rev-${crypto.randomUUID()}`;
    next.errorCards[id] = {
      id, subject: n.subjectName, question: n.question, note: n.note,
      attachmentName: null, easeFactor: 2.5, intervalDays: 0, reps: 0,
      dueDate: plan.today, updatedAt: now, deletedAt: null, subjectId,
    };
    counts.createdCards += 1;
  }
  for (const row of selected) {
    const n = row.normalized;
    if (n?.kind !== 'reschedule') continue;
    const item = next.studyItems[n.id];
    if (!item || item.deletedAt !== null) continue;
    next.studyItems[n.id] = {
      ...item,
      originalDate: item.originalDate ?? item.scheduledDate,
      scheduledDate: n.targetDate,
      updatedAt: now,
    };
    counts.rescheduled += 1;
  }

  try {
    await store.commit(next);
  } catch {
    return { ok: false, error: { code: 'COMMIT_FAILED', message: 'ذخیره تغییرات ناموفق بود. دوباره تلاش کن.' } };
  }
  return { ok: true, value: counts };
}
