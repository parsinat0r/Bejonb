export function snapLeftForIndex(index: number, width: number): number {
  return index === 0 ? 0 : -index * width;
}

export function clampedScrollIndex(scrollLeft: number, width: number, count: number): number {
  if (width <= 0 || count <= 1) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(-scrollLeft / width)));
}

export function isNearSnap(scrollLeft: number, width: number, count: number, tolerance = 1): boolean {
  if (width <= 0) return true;
  const idx = clampedScrollIndex(scrollLeft, width, count);
  return Math.abs(scrollLeft - snapLeftForIndex(idx, width)) <= tolerance;
}
