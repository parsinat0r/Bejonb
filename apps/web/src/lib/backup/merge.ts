import { firstRunPreferences, type BackupPreferences, type UniversalBackupSnapshot } from '../domain/model';
import type { BackupCounts } from './schema';

function mergeMap<T extends { updatedAt: number }>(
  local: Record<string, T>,
  incoming: Record<string, T>,
): { merged: Record<string, T>; added: number; updated: number } {
  const merged: Record<string, T> = {};
  for (const [k, v] of Object.entries(local)) merged[k] = structuredClone(v);
  let added = 0;
  let updated = 0;
  for (const [k, inc] of Object.entries(incoming)) {
    const cur = merged[k];
    if (!cur) {
      merged[k] = structuredClone(inc);
      added += 1;
    } else if (inc.updatedAt > cur.updatedAt) {
      merged[k] = structuredClone(inc);
      updated += 1;
    }
    // Equal updatedAt keeps local record.
  }
  return { merged, added, updated };
}

function liveCount<T extends { deletedAt: number | null }>(map: Record<string, T>): number {
  let n = 0;
  for (const v of Object.values(map)) {
    if (v.deletedAt === null) n += 1;
  }
  return n;
}

export function resolveIncomingPreferences(
  local: BackupPreferences | null,
  incoming: BackupPreferences | null,
): BackupPreferences | null {
  if (!incoming) return local ? structuredClone(local) : null;
  const fallbackCats = local?.enabledOccasionCategories?.length
    ? local.enabledOccasionCategories
    : firstRunPreferences().enabledOccasionCategories;
  const categories = incoming.enabledOccasionCategories.length > 0
    ? [...incoming.enabledOccasionCategories]
    : [...fallbackCats];
  const dailyGoal = incoming.dailyFocusGoalMinutes !== null && incoming.dailyFocusGoalMinutes !== undefined
    ? incoming.dailyFocusGoalMinutes
    : (local?.dailyFocusGoalMinutes ?? 0);
  return {
    ...structuredClone(incoming),
    enabledOccasionCategories: categories,
    dailyFocusGoalMinutes: dailyGoal,
  };
}

export function mergeBackup(
  local: UniversalBackupSnapshot,
  incoming: UniversalBackupSnapshot,
): { snapshot: UniversalBackupSnapshot; counts: BackupCounts } {
  const items = mergeMap(local.studyItems, incoming.studyItems);
  const subjects = mergeMap(local.subjects, incoming.subjects);
  const plans = mergeMap(local.studyPlans, incoming.studyPlans);
  const completions = mergeMap(local.itemCompletions, incoming.itemCompletions);
  const goals = mergeMap(local.goalEvents, incoming.goalEvents);
  const overrides = mergeMap(local.dayOverrides, incoming.dayOverrides);
  const sessions = mergeMap(local.studySessions, incoming.studySessions);
  const cards = mergeMap(local.errorCards, incoming.errorCards);
  const mocks = mergeMap(local.mockResults, incoming.mockResults);

  const snapshot: UniversalBackupSnapshot = {
    schemaVersion: 3,
    exportedAt: Math.max(local.exportedAt, incoming.exportedAt),
    subjects: subjects.merged,
    studyPlans: plans.merged,
    studyItems: items.merged,
    itemCompletions: completions.merged,
    goalEvents: goals.merged,
    dayOverrides: overrides.merged,
    studySessions: sessions.merged,
    errorCards: cards.merged,
    mockResults: mocks.merged,
    preferences: resolveIncomingPreferences(local.preferences, incoming.preferences),
  };

  return {
    snapshot,
    counts: {
      tasks: liveCount(incoming.studyItems),
      groups: liveCount(incoming.subjects),
      sessions: liveCount(incoming.studySessions),
      cards: liveCount(incoming.errorCards),
      addedTasks: items.added,
      updatedTasks: items.updated,
    },
  };
}

export function replaceRecords(
  local: UniversalBackupSnapshot,
  incoming: UniversalBackupSnapshot,
): { snapshot: UniversalBackupSnapshot; counts: BackupCounts } {
  const snapshot: UniversalBackupSnapshot = {
    ...structuredClone(incoming),
    schemaVersion: 3,
    preferences: resolveIncomingPreferences(local.preferences, incoming.preferences),
  };
  return {
    snapshot,
    counts: {
      tasks: liveCount(incoming.studyItems),
      groups: liveCount(incoming.subjects),
      sessions: liveCount(incoming.studySessions),
      cards: liveCount(incoming.errorCards),
      addedTasks: liveCount(incoming.studyItems),
      updatedTasks: 0,
    },
  };
}
