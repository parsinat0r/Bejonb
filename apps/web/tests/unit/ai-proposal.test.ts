import { describe, expect, it } from 'vitest';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { buildAutonomousPrompt, buildCompactContext } from '../../src/lib/ai/prompt';
import { parseProposalJson } from '../../src/lib/ai/parse-proposal';
import { validateProposal } from '../../src/lib/ai/validate-proposal';
import { applyApprovedProposal } from '../../src/lib/ai/apply-proposal';

describe('AI proposal prompt & parser (Task 8.5)', () => {
  it('builds bounded context and prompt from explicit today without leaking keys', () => {
    const snap = emptyBackup(100);
    snap.studyItems['t1'] = createStudyItem({ id: 't1', title: 'زیست فصل ۱', scheduledDate: '2026-12-24', updatedAt: 1 });
    const ctx = buildCompactContext(snap, '2026-12-24');
    expect(ctx).toContain('2026-12-24');
    expect(ctx).toContain('زیست فصل ۱');
    expect(ctx).not.toContain('apiKey');

    const prompt = buildAutonomousPrompt('برنامه‌ام رو بچین', ctx);
    expect(prompt).toContain('برنامه‌ام رو بچین');
    expect(prompt).toContain('summaryFa');
  });

  it('strips Markdown fences, tolerates unknown fields, and rejects summary-only proposals', () => {
    const fenced = 'توضیح:\n```json\n{"summaryFa":"برنامه آماده","extra":1,"tasksToCreate":[{"title":"ریاضی","estimatedMinutes":20,"unknown":true}]}\n```';
    const parsed = parseProposalJson(fenced);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.summaryFa).toBe('برنامه آماده');
      expect(parsed.value.tasksToCreate).toHaveLength(1);
    }

    const summaryOnly = parseProposalJson('{"summaryFa":"فقط توضیح"}');
    expect(summaryOnly.ok).toBe(false);
    if (!summaryOnly.ok) {
      expect(summaryOnly.error.message).toBe('هیچ پاسخ یا عملیات قابل اجرایی در خروجی یافت نشد.');
    }

    expect(parseProposalJson('no braces here').ok).toBe(false);
    expect(parseProposalJson('{"summaryFa":"x","tasksToCreate":"wrong-type"}').ok).toBe(false);
  });
});

describe('validateProposal & applyApprovedProposal (Task 8.5 + W09)', () => {
  it('leaves deletions unchecked by default, flags invalid rows as needsAttention, and applies selected rows atomically', async () => {
    let snap = emptyBackup(100);
    snap.studyItems['t1'] = createStudyItem({ id: 't1', title: 'کار واقعی برای حذف', scheduledDate: '2026-12-24', updatedAt: 1 });

    const parsed = parseProposalJson(JSON.stringify({
      summaryFa: 'دو پیشنهاد',
      tasksToCreate: [
        { title: 'وظیفه جدید', subjectName: 'فیزیک', estimatedMinutes: 500, priority: 'P1', scheduledDate: '2026-12-24' },
        { title: '   ', scheduledDate: '2026-12-24' },
      ],
      tasksToDelete: [
        { id: 't1', reason: 'عنوان گمراه‌کننده' },
        { id: 'missing-id', reason: 'ناموجود' },
      ],
    }));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const plan = validateProposal(parsed.value, snap, '2026-12-24', 'rev-1');
    const createRow = plan.rows.find((r) => r.kind === 'createTask' && r.status === 'accepted')!;
    const badCreate = plan.rows.find((r) => r.kind === 'createTask' && r.status === 'needsAttention')!;
    const deleteRow = plan.rows.find((r) => r.kind === 'deleteTask' && r.status === 'accepted')!;
    const badDelete = plan.rows.find((r) => r.kind === 'deleteTask' && r.status === 'needsAttention')!;

    // W09 safety contract
    expect(createRow.defaultSelected).toBe(true);
    expect(createRow.implicitGroup).toBe('فیزیک');
    expect(badCreate.defaultSelected).toBe(false);
    expect(deleteRow.defaultSelected).toBe(false);
    expect(deleteRow.targetLabel).toContain('کار واقعی برای حذف');
    expect(badDelete.defaultSelected).toBe(false);

    // Apply only creation (deletion NOT selected)
    let committed = snap;
    const result = await applyApprovedProposal(
      plan,
      new Set([createRow.rowId]),
      {
        revision: () => 'rev-1',
        snapshot: () => snap,
        commit: async (next) => { committed = next; snap = next; },
      },
      2000,
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.createdTasks).toBe(1);
      expect(result.value.createdGroups).toBe(1);
      expect(result.value.deletedTasks).toBe(0);
    }
    const created = Object.values(committed.studyItems).find((i) => i.title === 'وظیفه جدید')!;
    expect(created.estimatedMinutes).toBe(360); // clamped 5..360
    expect(committed.studyItems['t1']?.deletedAt).toBeNull(); // untouched!

    // Stale revision rejected with zero writes
    const stale = await applyApprovedProposal(
      plan,
      new Set([deleteRow.rowId]),
      {
        revision: () => 'rev-2',
        snapshot: () => snap,
        commit: async () => { throw new Error('must not write'); },
      },
      3000,
    );
    expect(stale.ok).toBe(false);
  });
});
