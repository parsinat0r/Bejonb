import type { IsoDate, MockResult, Subject } from '../model';
import type { PlanProjectionInput } from './plan-projection';
import { subjectStats } from './universal-plan';

export interface SubjectProgress {
  subjectId: string | null;
  title: string;
  colorTokenIndex: number;
  completedMinutes: number;
  plannedMinutes: number;
  completedCount: number;
  totalCount: number;
}

export interface MockResultsSummary {
  count: number;
  averagePercent: number | null;
  latest: MockResult | null;
}

export function subjectProgress(
  input: PlanProjectionInput,
  subjects: readonly Subject[],
): SubjectProgress[] {
  const byId = new Map(subjects.filter((s) => !s.isArchived && s.deletedAt == null).map((s) => [s.id, s]));
  return subjectStats(input).map((stat) => {
    const resolved = stat.subjectId ? byId.get(stat.subjectId) : undefined;
    return {
      subjectId: resolved ? resolved.id : null,
      title: resolved ? resolved.name : 'عمومی',
      colorTokenIndex: resolved ? resolved.colorTokenIndex : 0,
      completedMinutes: stat.completedMinutes,
      plannedMinutes: stat.plannedMinutes,
      completedCount: stat.completedTasks,
      totalCount: stat.totalTasks,
    };
  });
}

export function mockResultsSummary(
  results: readonly MockResult[],
  from: IsoDate,
  to: IsoDate,
): MockResultsSummary {
  const selected = results
    .filter((r) => r.deletedAt == null && r.localDate >= from && r.localDate <= to && Number.isFinite(r.scorePercent))
    .sort((a, b) => a.localDate.localeCompare(b.localDate) || a.id.localeCompare(b.id));

  if (selected.length === 0) return { count: 0, averagePercent: null, latest: null };
  const total = selected.reduce((sum, r) => sum + r.scorePercent, 0);
  return {
    count: selected.length,
    averagePercent: total / selected.length,
    latest: selected[selected.length - 1]!,
  };
}
