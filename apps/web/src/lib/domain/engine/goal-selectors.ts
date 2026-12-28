import type { Repository } from '../../data/repository';
import { daysBetween, gregorianParts } from '../date/gregorian';
import { newId } from '../model';
import type { GoalEvent, IsoDate, Subject } from '../model';

export function activeSubjects(repo: Repository): Subject[] {
  return repo.subjects().filter((group) => !group.isArchived);
}

export function activeGoals(repo: Repository): GoalEvent[] {
  return repo.goalEvents();
}

export function primaryGoal(repo: Repository): GoalEvent | null {
  return activeGoals(repo).find((goal) => goal.isPrimaryCountdown) ?? null;
}

export function daysUntilGoal(goal: GoalEvent, today: IsoDate): number {
  return daysBetween(today, goal.targetDate);
}

export function subjectFor(subjects: readonly Subject[], id: string | null): Subject | undefined {
  return subjects.find((subject) => subject.id === id && !subject.isArchived && subject.deletedAt == null);
}

type SubjectInput = Omit<Subject, 'id' | 'createdAt' | 'updatedAt' | 'isArchived' | 'deletedAt'> & { id?: string };
type GoalInput = Omit<GoalEvent, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'isPrimaryCountdown'>
  & { id?: string; isPrimaryCountdown?: boolean };

export async function applySubject(repo: Repository, input: SubjectInput): Promise<Subject> {
  const name = input.name.trim();
  if (!name) throw new Error('Subject name is required');
  const current = repo.subjects().find(({ id }) => id === input.id);
  const id = input.id ?? newId('sub');
  await repo.saveSubject({
    ...input, id, name, createdAt: current?.createdAt ?? 0, updatedAt: 0,
    isArchived: current?.isArchived ?? false, deletedAt: null,
  });
  return repo.subjects().find((item) => item.id === id)!;
}

export async function applyGoal(repo: Repository, input: GoalInput): Promise<GoalEvent> {
  const title = input.title.trim();
  if (!title) throw new Error('Goal title is required');
  gregorianParts(input.targetDate);
  const current = repo.goalEvents().find(({ id }) => id === input.id);
  const id = input.id ?? newId('goal');
  await repo.saveGoal({
    ...input, id, title, createdAt: current?.createdAt ?? 0, updatedAt: 0,
    isPrimaryCountdown: input.isPrimaryCountdown ?? current?.isPrimaryCountdown ?? false, deletedAt: null,
  });
  return repo.goalEvents().find((item) => item.id === id)!;
}
