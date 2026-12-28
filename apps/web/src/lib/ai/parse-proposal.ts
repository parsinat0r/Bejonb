import type { AiActionProposal, AiResult } from './types';

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function stripFences(raw: string): string {
  return raw.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
}

function readArray<T>(obj: Record<string, unknown>, key: string): AiResult<T[]> {
  const val = obj[key];
  if (val === undefined) return { ok: true, value: [] };
  if (!Array.isArray(val)) {
    return { ok: false, error: { code: 'WRONG_TYPE', field: key, message: `فیلد ${key} باید آرایه باشه.` } };
  }
  return { ok: true, value: val as T[] };
}

export function parseProposalJson(text: string): AiResult<AiActionProposal> {
  const cleaned = stripFences(text);
  if (!cleaned) {
    return { ok: false, error: { code: 'EMPTY', message: 'هیچ پاسخ یا عملیات قابل اجرایی در خروجی یافت نشد.' } };
  }
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) {
    return { ok: false, error: { code: 'NO_JSON', message: 'ساختار JSON در متن پیدا نشد.' } };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return { ok: false, error: { code: 'MALFORMED_JSON', message: 'JSON ورودی قابل خواندن نیست.' } };
  }

  if (!isObj(parsed)) {
    return { ok: false, error: { code: 'MALFORMED_JSON', message: 'JSON ورودی باید یک آبجکت باشه.' } };
  }
  if (typeof parsed.summaryFa !== 'string' || parsed.summaryFa.trim().length === 0) {
    return { ok: false, error: { code: 'WRONG_TYPE', field: 'summaryFa', message: 'خلاصه فارسی (summaryFa) وجود نداره.' } };
  }

  const groups = readArray<AiActionProposal['groupsToCreate'][number]>(parsed, 'groupsToCreate');
  if (!groups.ok) return groups;
  const tasks = readArray<AiActionProposal['tasksToCreate'][number]>(parsed, 'tasksToCreate');
  if (!tasks.ok) return tasks;
  const updates = readArray<AiActionProposal['tasksToUpdate'][number]>(parsed, 'tasksToUpdate');
  if (!updates.ok) return updates;
  const deletes = readArray<AiActionProposal['tasksToDelete'][number]>(parsed, 'tasksToDelete');
  if (!deletes.ok) return deletes;
  const goals = readArray<AiActionProposal['goalsToCreate'][number]>(parsed, 'goalsToCreate');
  if (!goals.ok) return goals;
  const cards = readArray<AiActionProposal['flashcardsToCreate'][number]>(parsed, 'flashcardsToCreate');
  if (!cards.ok) return cards;
  const reschedules = readArray<AiActionProposal['reschedules'][number]>(parsed, 'reschedules');
  if (!reschedules.ok) return reschedules;

  const totalActions =
    groups.value.length +
    tasks.value.length +
    updates.value.length +
    deletes.value.length +
    goals.value.length +
    cards.value.length +
    reschedules.value.length;

  if (totalActions === 0) {
    return { ok: false, error: { code: 'NO_ACTIONS', message: 'هیچ پاسخ یا عملیات قابل اجرایی در خروجی یافت نشد.' } };
  }

  return {
    ok: true,
    value: {
      summaryFa: parsed.summaryFa.trim(),
      groupsToCreate: groups.value,
      tasksToCreate: tasks.value,
      tasksToUpdate: updates.value,
      tasksToDelete: deletes.value,
      goalsToCreate: goals.value,
      flashcardsToCreate: cards.value,
      reschedules: reschedules.value,
    },
  };
}
