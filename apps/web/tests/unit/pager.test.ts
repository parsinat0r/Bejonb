import { describe, expect, it } from 'vitest';
import { clampedScrollIndex, isNearSnap, snapLeftForIndex } from '../../src/lib/ui/pager';

describe('pager helpers (VP03)', () => {
  it('computes RTL negative snap offsets and clamps scroll indices', () => {
    expect(snapLeftForIndex(0, 358)).toBe(0);
    expect(snapLeftForIndex(1, 358)).toBe(-358);
    expect(snapLeftForIndex(3, 358)).toBe(-1074);
    expect(clampedScrollIndex(0, 358, 4)).toBe(0);
    expect(clampedScrollIndex(-358, 358, 4)).toBe(1);
    expect(clampedScrollIndex(-1074, 358, 4)).toBe(3);
    expect(clampedScrollIndex(50, 358, 4)).toBe(0);
    expect(clampedScrollIndex(-5000, 358, 4)).toBe(3);
    expect(clampedScrollIndex(-100, 0, 4)).toBe(0);
  });

  it('detects when scrollLeft is within tolerance of a snap stop', () => {
    expect(isNearSnap(0, 358, 4)).toBe(true);
    expect(isNearSnap(-358.5, 358, 4)).toBe(true);
    expect(isNearSnap(-356, 358, 4)).toBe(false);
    expect(isNearSnap(-242, 358, 4)).toBe(false);
    expect(isNearSnap(-1074, 358, 4)).toBe(true);
  });
});
