import type { Repository } from '../data/repository';
import { isValidFocusRecord, sessionIdFor, settleFocus, type FocusRecord } from '../domain/engine/focus-timer';

export type FocusRecoveryResult =
  | { kind: 'none' }
  | { kind: 'invalid' }
  | { kind: 'paused'; record: FocusRecord }
  | { kind: 'running'; record: FocusRecord }
  | { kind: 'settled'; record: FocusRecord }
  | { kind: 'already-settled'; record: FocusRecord };

// Recovery evaluates one persisted record and never auto-starts the next Pomodoro phase.
export async function recoverFocus(
  repo: Repository,
  now: number,
  subject = 'عمومی',
): Promise<FocusRecoveryResult> {
  const raw = repo.activeFocus();
  if (raw === null || raw === undefined) return { kind: 'none' };
  if (!isValidFocusRecord(raw)) {
    await repo.setActiveFocus(null);
    return { kind: 'invalid' };
  }

  if (raw.finishedAt !== null) {
    const logged = await repo.commitFocus(raw, {
      nextFocus: raw,
      logWork: raw.phase === 'WORK',
      subject,
    });
    return { kind: logged ? 'settled' : 'already-settled', record: raw };
  }

  if (raw.anchor.kind === 'paused') return { kind: 'paused', record: raw };

  const { record, completedNow } = settleFocus(raw, now);
  if (!completedNow) return { kind: 'running', record };

  const alreadyLogged = repo.sessions().some((s) => s.id === sessionIdFor(record));
  const logged = await repo.commitFocus(record, {
    nextFocus: record,
    logWork: record.phase === 'WORK',
    subject,
  });
  return { kind: logged && !alreadyLogged ? 'settled' : 'already-settled', record };
}
