import { describe, expect, it } from 'vitest';
import { resumeIndexFor, type ResolvedTourStep } from '../../src/routes/onboarding/tour-owner';

describe('tour-owner helpers (C18)', () => {
  const fakeSteps: ResolvedTourStep[] = [
    { step: { id: 'a', selector: '[data-tour="a"]', copy: 'A' }, el: {} as HTMLElement, title: 'A', body: 'A' },
    { step: { id: 'b', selector: '[data-tour="b"]', copy: 'B' }, el: {} as HTMLElement, title: 'B', body: 'B' },
    { step: { id: 'c', selector: '[data-tour="c"]', copy: 'C' }, el: {} as HTMLElement, title: 'C', body: 'C' },
  ];

  it('resumes at matching stable step ID and restarts at 0 for unknown/missing IDs', () => {
    expect(resumeIndexFor(fakeSteps, null)).toBe(0);
    expect(resumeIndexFor(fakeSteps, 'unknown-step')).toBe(0);
    expect(resumeIndexFor(fakeSteps, 'b')).toBe(1);
    expect(resumeIndexFor(fakeSteps, 'c')).toBe(2);
  });
});
