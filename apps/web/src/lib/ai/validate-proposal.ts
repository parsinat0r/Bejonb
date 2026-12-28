import { isIsoDate } from '../domain/date/gregorian';
import type { IsoDate, TaskPriority, UniversalBackupSnapshot } from '../domain/model';
import type { AiActionProposal, ProposalPlan, ProposalRow } from './types';

const VALID_PRIORITIES = new Map<string, TaskPriority>([
  ['P1', 'P1'], ['ESSENTIAL', 'P1'], ['FLOOR', 'P1'], ['URGENT', 'P1'], ['1', 'P1'],
  ['P2', 'P2'], ['HIGH', 'P2'], ['2', 'P2'],
  ['P3', 'P3'], ['MEDIUM', 'P3'], ['3', 'P3'],
  ['P4', 'P4'], ['NORMAL', 'P4'], ['LOW', 'P4'], ['4', 'P4'],
]);

function parseStrictPriority(raw: string | undefined): TaskPriority | null {
  if (raw === undefined) return 'P4';
  return VALID_PRIORITIES.get(raw.trim().toUpperCase()) ?? null;
}

const clampMinutes = (n: number): number => Math.max(5, Math.min(360, Math.round(n)));

export function validateProposal(
  proposal: AiActionProposal,
  snapshot: UniversalBackupSnapshot,
  today: IsoDate,
  revision: string,
): ProposalPlan {
  const existingGroupNames = new Set(
    Object.values(snapshot.subjects)
      .filter((s) => s.deletedAt === null)
      .map((s) => s.name.trim().toLowerCase()),
  );
  const rows: ProposalRow[] = [];
  let seq = 0;
  const nextId = (prefix: string) => `${prefix}-${++seq}`;

  const implicitIfNew = (name: string | undefined): string | undefined => {
    const trimmed = name?.trim();
    if (!trimmed) return undefined;
    return existingGroupNames.has(trimmed.toLowerCase()) ? undefined : trimmed;
  };

  for (const g of proposal.groupsToCreate) {
    const name = typeof g.name === 'string' ? g.name.trim() : '';
    if (!name) {
      rows.push({
        rowId: nextId('grp'), kind: 'createGroup', status: 'needsAttention',
        defaultSelected: false, targetLabel: 'گروه بدون نام', detail: '', issue: 'نام گروه خالیه.',
      });
    } else if (existingGroupNames.has(name.toLowerCase())) {
      rows.push({
        rowId: nextId('grp'), kind: 'createGroup', status: 'needsAttention',
        defaultSelected: false, targetLabel: name, detail: 'این گروه از قبل وجود داره.', issue: 'تکراری',
      });
    } else {
      rows.push({
        rowId: nextId('grp'), kind: 'createGroup', status: 'accepted',
        defaultSelected: true, targetLabel: name, detail: 'گروه جدید',
        normalized: { kind: 'createGroup', name, colorTokenIndex: g.colorTokenIndex },
      });
    }
  }

  for (const t of proposal.tasksToCreate) {
    const title = typeof t.title === 'string' ? t.title.trim() : '';
    const priority = parseStrictPriority(t.priority);
    const date = t.scheduledDate ?? null;
    if (!title) {
      rows.push({
        rowId: nextId('task'), kind: 'createTask', status: 'needsAttention',
        defaultSelected: false, targetLabel: 'وظیفه بدون عنوان', detail: '', issue: 'عنوان خالیه.',
      });
    } else if (!priority) {
      rows.push({
        rowId: nextId('task'), kind: 'createTask', status: 'needsAttention',
        defaultSelected: false, targetLabel: title, detail: '', issue: `اولویت نامعتبر: ${t.priority}`,
      });
    } else if (date !== null && !isIsoDate(date)) {
      rows.push({
        rowId: nextId('task'), kind: 'createTask', status: 'needsAttention',
        defaultSelected: false, targetLabel: title, detail: '', issue: `تاریخ نامعتبر: ${date}`,
      });
    } else {
      const estimatedMinutes = clampMinutes(typeof t.estimatedMinutes === 'number' ? t.estimatedMinutes : 30);
      const subjectName = t.subjectName?.trim() || 'عمومی';
      rows.push({
        rowId: nextId('task'), kind: 'createTask', status: 'accepted',
        defaultSelected: true, targetLabel: title,
        detail: `${subjectName} · ${estimatedMinutes} دقیقه · ${priority}`,
        implicitGroup: subjectName !== 'عمومی' ? implicitIfNew(subjectName) : undefined,
        normalized: {
          kind: 'createTask',
          title,
          subjectName,
          estimatedMinutes,
          priority,
          scheduledDate: date,
          scheduledTime: t.scheduledTime ?? null,
          notes: t.notes?.trim() ?? '',
        },
      });
    }
  }

  for (const u of proposal.tasksToUpdate) {
    const target = snapshot.studyItems[u.id];
    if (!target || target.deletedAt !== null) {
      rows.push({
        rowId: nextId('upd'), kind: 'updateTask', status: 'needsAttention',
        defaultSelected: false, targetId: u.id, targetLabel: u.id, detail: '', issue: 'وظیفه پیدا نشد.',
      });
      continue;
    }
    const priority = u.priority !== undefined ? parseStrictPriority(u.priority) : undefined;
    if (priority === null) {
      rows.push({
        rowId: nextId('upd'), kind: 'updateTask', status: 'needsAttention',
        defaultSelected: false, targetId: u.id, targetLabel: target.title, detail: '', issue: `اولویت نامعتبر: ${u.priority}`,
      });
      continue;
    }
    if (u.scheduledDate !== undefined && !isIsoDate(u.scheduledDate)) {
      rows.push({
        rowId: nextId('upd'), kind: 'updateTask', status: 'needsAttention',
        defaultSelected: false, targetId: u.id, targetLabel: target.title, detail: '', issue: `تاریخ نامعتبر: ${u.scheduledDate}`,
      });
      continue;
    }
    const estimatedMinutes = u.estimatedMinutes !== undefined ? clampMinutes(u.estimatedMinutes) : undefined;
    const title = u.title?.trim() ? u.title.trim() : undefined;
    const changesSomething =
      (title !== undefined && title !== target.title) ||
      (estimatedMinutes !== undefined && estimatedMinutes !== target.estimatedMinutes) ||
      (priority !== undefined && priority !== target.priority) ||
      (u.scheduledDate !== undefined && u.scheduledDate !== target.scheduledDate) ||
      (u.scheduledTime !== undefined && u.scheduledTime !== target.scheduledTime) ||
      (u.markDone !== undefined && (u.markDone ? target.status !== 'DONE' : target.status === 'DONE')) ||
      (u.notes !== undefined && u.notes.trim() !== target.notes);
    if (!changesSomething) {
      rows.push({
        rowId: nextId('upd'), kind: 'updateTask', status: 'needsAttention',
        defaultSelected: false, targetId: u.id, targetLabel: target.title, detail: 'بدون تغییر', issue: 'بدون تغییر',
      });
      continue;
    }
    rows.push({
      rowId: nextId('upd'), kind: 'updateTask', status: 'accepted',
      defaultSelected: true, targetId: u.id, targetLabel: target.title,
      detail: 'به‌روزرسانی وظیفه',
      normalized: {
        kind: 'updateTask', id: u.id, title, estimatedMinutes, priority,
        scheduledDate: u.scheduledDate, scheduledTime: u.scheduledTime,
        markDone: u.markDone, notes: u.notes?.trim(),
      },
    });
  }

  for (const d of proposal.tasksToDelete) {
    const target = snapshot.studyItems[d.id];
    if (!target || target.deletedAt !== null) {
      rows.push({
        rowId: nextId('del'), kind: 'deleteTask', status: 'needsAttention',
        defaultSelected: false, targetId: d.id, targetLabel: d.id, detail: '', issue: 'وظیفه پیدا نشد.',
      });
    } else {
      // W09: deletions are ALWAYS unchecked by default and display the real local target.
      rows.push({
        rowId: nextId('del'), kind: 'deleteTask', status: 'accepted',
        defaultSelected: false, targetId: d.id,
        targetLabel: `حذف: ${target.title}`,
        detail: d.reason?.trim() || 'حذف وظیفه',
        normalized: { kind: 'deleteTask', id: d.id },
      });
    }
  }

  for (const g of proposal.goalsToCreate) {
    const title = typeof g.title === 'string' ? g.title.trim() : '';
    if (!title || !isIsoDate(g.targetDate)) {
      rows.push({
        rowId: nextId('goal'), kind: 'createGoal', status: 'needsAttention',
        defaultSelected: false, targetLabel: title || 'هدف نامعتبر', detail: '', issue: 'عنوان یا تاریخ هدف نامعتبره.',
      });
    } else {
      const subjectName = g.subjectName?.trim() || '';
      rows.push({
        rowId: nextId('goal'), kind: 'createGoal', status: 'accepted',
        defaultSelected: true, targetLabel: title, detail: g.targetDate,
        implicitGroup: implicitIfNew(subjectName),
        normalized: { kind: 'createGoal', title, targetDate: g.targetDate, subjectName, notes: g.notes?.trim() ?? '' },
      });
    }
  }

  for (const c of proposal.flashcardsToCreate) {
    const q = typeof c.question === 'string' ? c.question.trim() : '';
    const a = typeof c.answer === 'string' ? c.answer.trim() : '';
    if (!q || !a) {
      rows.push({
        rowId: nextId('card'), kind: 'createFlashcard', status: 'needsAttention',
        defaultSelected: false, targetLabel: q || 'کارت نامعتبر', detail: '', issue: 'سوال یا پاسخ خالیه.',
      });
    } else {
      const subjectName = c.subjectName?.trim() || 'عمومی';
      const note = [a, c.note?.trim() ?? ''].filter(Boolean).join('\n');
      rows.push({
        rowId: nextId('card'), kind: 'createFlashcard', status: 'accepted',
        defaultSelected: true, targetLabel: q, detail: subjectName,
        implicitGroup: subjectName !== 'عمومی' ? implicitIfNew(subjectName) : undefined,
        normalized: { kind: 'createFlashcard', subjectName, question: q, note },
      });
    }
  }

  for (const r of proposal.reschedules) {
    const target = snapshot.studyItems[r.id];
    if (!target || target.deletedAt !== null || !isIsoDate(r.targetDate)) {
      rows.push({
        rowId: nextId('move'), kind: 'reschedule', status: 'needsAttention',
        defaultSelected: false, targetId: r.id, targetLabel: target?.title ?? r.id, detail: '', issue: 'هدف یا تاریخ انتقال نامعتبره.',
      });
    } else {
      rows.push({
        rowId: nextId('move'), kind: 'reschedule', status: 'accepted',
        defaultSelected: true, targetId: r.id, targetLabel: target.title, detail: `انتقال به ${r.targetDate}`,
        normalized: { kind: 'reschedule', id: r.id, targetDate: r.targetDate },
      });
    }
  }

  return { revision, today, summaryFa: proposal.summaryFa, rows };
}
