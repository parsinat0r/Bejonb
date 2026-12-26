import type { TourSection } from '../../lib/data/guidance';
import { TOUR_STEPS, type TourStep } from './tour-steps';

export function isElementVisible(el: HTMLElement | null): el is HTMLElement {
  if (!el || !el.isConnected) return false;
  if (el.closest('[inert]')) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

export function resolveTargetInOwner(
  owner: ParentNode | null,
  selector: string,
  fallbackSelector?: string,
  allowDockFab = false,
): { el: HTMLElement; usedFallback: boolean } | null {
  const roots: ParentNode[] = owner ? [owner] : [];
  if (allowDockFab && typeof document !== 'undefined') {
    const dock = document.querySelector('.dock-chrome');
    if (dock) roots.push(dock);
  }
  for (const root of roots) {
    const el = root.querySelector<HTMLElement>(selector);
    if (isElementVisible(el)) return { el, usedFallback: false };
  }
  if (fallbackSelector) {
    for (const root of roots) {
      const fb = root.querySelector<HTMLElement>(fallbackSelector);
      if (isElementVisible(fb)) return { el: fb, usedFallback: true };
    }
  }
  return null;
}

export function ownerRootFor(section: TourSection): ParentNode | null {
  if (typeof document === 'undefined') return null;
  if (section === 'today') return document.querySelector('.tab-panel[data-tab="/today"]');
  if (section === 'calendar') return document.querySelector('.tab-panel[data-tab="/calendar"]');
  if (section === 'plan' || section === 'review') return document.querySelector('.tab-panel[data-tab="/plan"]');
  if (section === 'analytics') return document.querySelector('.tab-panel[data-tab="/analytics"]');
  if (section === 'story') return document.querySelector('.story-sheet');
  if (section === 'settings') return document.querySelector('.shell-overlay');
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('dialog[open]'));
  return dialogs.at(-1) ?? null;
}

export interface ResolvedTourStep {
  step: TourStep;
  el: HTMLElement;
  title: string;
  body: string;
}

export function buildActiveStepList(section: TourSection, owner: ParentNode | null): ResolvedTourStep[] {
  const out: ResolvedTourStep[] = [];
  const allowDockFab = section === 'today';
  for (const step of TOUR_STEPS[section]) {
    const hit = resolveTargetInOwner(owner, step.selector, step.fallbackSelector, allowDockFab);
    if (!hit) {
      if (step.optional) continue;
      continue;
    }
    out.push({
      step,
      el: hit.el,
      title: hit.usedFallback ? (step.fallbackTitle ?? step.title ?? '') : (step.title ?? ''),
      body: hit.usedFallback ? (step.fallbackCopy ?? step.copy) : step.copy,
    });
  }
  return out;
}

export function resumeIndexFor(steps: readonly ResolvedTourStep[], savedStepId?: string | null): number {
  if (!savedStepId) return 0;
  const idx = steps.findIndex((entry) => entry.step.id === savedStepId);
  return idx >= 0 ? idx : 0;
}
