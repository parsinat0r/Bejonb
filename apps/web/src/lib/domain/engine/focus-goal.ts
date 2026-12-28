import type { IsoDate, StudySession } from '../model';

export function loggedFocusMinutes(sessions: readonly StudySession[], date: IsoDate): number {
  const seen = new Set<string>();
  let total = 0;
  for (const s of sessions) {
    if (s.deletedAt !== null || s.localDate !== date || s.durationMinutes <= 0) continue;
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    total += s.durationMinutes;
  }
  return total;
}
