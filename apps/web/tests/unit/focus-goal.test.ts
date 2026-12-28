import { describe, expect, it } from 'vitest';
import { loggedFocusMinutes } from '../../src/lib/domain/engine/focus-goal';
import type { StudySession } from '../../src/lib/domain/model';

function session(id: string, localDate: string, durationMinutes: number, deletedAt: number | null = null): StudySession {
  return { id, taskId: null, subject: 'عمومی', localDate, durationMinutes, startedAt: 1, endedAt: 2, updatedAt: 1, deletedAt, itemId: null };
}

describe('loggedFocusMinutes (M8 W3 / A2)', () => {
  it('sums unique live positive sessions on the exact local date only', () => {
    const sessions: StudySession[] = [
      session('s1', '2026-12-24', 20),
      session('s2', '2026-12-24', 15),
      session('s2', '2026-12-24', 15), // duplicate ID ignored
      session('s3', '2026-12-24', 40, 100), // deleted ignored
      session('s4', '2026-12-24', 0), // zero ignored
      session('s5', '2026-12-23', 30), // adjacent day ignored
    ];
    expect(loggedFocusMinutes(sessions, '2026-12-24')).toBe(35);
    expect(loggedFocusMinutes(sessions, '2026-12-25')).toBe(0);
  });
});
