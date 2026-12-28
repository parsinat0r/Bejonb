import { rubberBand, shouldOpen } from '../motion/spring';

export type SheetSnap = 0 | 0.5 | 1;
export const ROW_ACTION_WIDTH = 88;
export const ROW_DRAG_SLOP = 8;
export const ROW_HOLD_MS = 450;
const ROW_VELOCITY = 0.35;

export function settleTarget(progress: number, velocityPxPerMs: number): SheetSnap {
  if (velocityPxPerMs > 0.5) return 1;
  if (velocityPxPerMs < -0.5) return 0;
  if (progress < 0.25) return 0;
  if (progress > 0.75) return 1;
  return 0.5;
}

export function sheetDismiss(progress: number, velocity: number): boolean {
  return progress > 0.35 || velocity > 0.5;
}

export function swipeRowOpen(open: boolean, offset: number, velocity: number): boolean {
  if (!open) return shouldOpen(offset, velocity, ROW_ACTION_WIDTH / 2, ROW_VELOCITY);
  if (velocity <= -ROW_VELOCITY) return false;
  return offset >= 24 || velocity >= ROW_VELOCITY;
}

export function swipeRowOffset(start: number, drag: number): number {
  const offset = Math.max(0, start + drag * 0.9);
  return offset <= 112 ? offset : 112 + rubberBand(offset - 112, ROW_ACTION_WIDTH);
}

export const taskOffset = (x: number, delta: number) =>
  Math.max(-118.8, Math.min(118.8, x + 0.9 * delta));

export const taskRelease = (x: number, cancelled = false): 'complete' | 'details' | null =>
  cancelled || Math.abs(x) < 88 ? null : x > 0 ? 'complete' : 'details';
