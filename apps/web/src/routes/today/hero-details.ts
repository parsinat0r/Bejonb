import type { TodayOccurrence } from './today-selectors';

export interface HeroGroupBreakdown {
  id: string;
  name: string;
  totalMinutes: number;
  doneMinutes: number;
  remainingMinutes: number;
  count: number;
  doneCount: number;
}

export interface HeroDetailsData {
  totalMinutes: number;
  doneMinutes: number;
  remainingMinutes: number;
  p1TotalMinutes: number;
  p1DoneMinutes: number;
  p1RemainingMinutes: number;
  p1Count: number;
  p1DoneCount: number;
  groups: HeroGroupBreakdown[];
}

export function buildHeroDetails(
  rows: readonly TodayOccurrence[],
  subjects: readonly { id: string; name: string }[],
): HeroDetailsData {
  const byId = new Map(subjects.map((s) => [s.id, s.name]));
  const groupMap = new Map<string, HeroGroupBreakdown>();
  let totalMinutes = 0;
  let doneMinutes = 0;
  let p1TotalMinutes = 0;
  let p1DoneMinutes = 0;
  let p1Count = 0;
  let p1DoneCount = 0;

  for (const row of rows) {
    const est = Math.max(0, row.item.estimatedMinutes);
    totalMinutes += est;
    if (row.done) doneMinutes += est;

    if (row.item.priority === 'P1') {
      p1Count++;
      p1TotalMinutes += est;
      if (row.done) {
        p1DoneCount++;
        p1DoneMinutes += est;
      }
    }

    const rawId = row.item.subjectId;
    const key = rawId && byId.has(rawId) ? rawId : '__general__';
    const name = rawId && byId.has(rawId) ? byId.get(rawId)! : 'عمومی';
    let entry = groupMap.get(key);
    if (!entry) {
      entry = { id: key, name, totalMinutes: 0, doneMinutes: 0, remainingMinutes: 0, count: 0, doneCount: 0 };
      groupMap.set(key, entry);
    }
    entry.count++;
    entry.totalMinutes += est;
    if (row.done) {
      entry.doneCount++;
      entry.doneMinutes += est;
    }
    entry.remainingMinutes = Math.max(0, entry.totalMinutes - entry.doneMinutes);
  }

  return {
    totalMinutes,
    doneMinutes,
    remainingMinutes: Math.max(0, totalMinutes - doneMinutes),
    p1TotalMinutes,
    p1DoneMinutes,
    p1RemainingMinutes: Math.max(0, p1TotalMinutes - p1DoneMinutes),
    p1Count,
    p1DoneCount,
    groups: [...groupMap.values()],
  };
}
