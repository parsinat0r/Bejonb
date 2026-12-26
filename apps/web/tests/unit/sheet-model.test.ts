import { describe, expect, it } from 'vitest';

import { nextTabIndex } from '../../src/lib/ui/focus-trap';
import { settleTarget, sheetDismiss, swipeRowOffset, swipeRowOpen, taskOffset, taskRelease } from '../../src/lib/ui/sheet-model';

describe('sheet gesture thresholds', () => {
  it.each([
    [0.24, 0, 0], [0.25, 0, 0.5], [0.75, 0, 0.5], [0.76, 0, 1],
    [0.15, 0.51, 1], [0.85, -0.51, 0], [0.6, 0.5, 0.5],
  ])('snaps %s at velocity %s to %s', (progress, velocity, target) => {
    expect(settleTarget(progress, velocity)).toBe(target);
  });

  it.each([
    [0.35, 0.5, false], [0.351, 0, true], [0.1, 0.51, true], [0, -0.8, false],
  ])('dismisses %s of downward travel at %s px/ms: %s', (travel, velocity, expected) => {
    expect(sheetDismiss(travel, velocity)).toBe(expected);
  });
});

describe('row reveal thresholds', () => {
  it.each([
    [false, 43.9, 0.34, false], [false, 44, 0, true], [false, 10, 0.35, true],
    [true, 23.9, 0, false], [true, 24, 0, true], [true, 80, -0.35, false],
  ])('from open=%s settles reveal %s at %s px/ms to open=%s', (open, offset, velocity, expected) => {
    expect(swipeRowOpen(open, offset, velocity)).toBe(expected);
  });

  it('moves at 0.9×, prevents reverse travel and resists overshoot without a hard jump', () => {
    expect(swipeRowOffset(0, -20)).toBe(0);
    expect(swipeRowOffset(0, 50)).toBe(45);
    expect(swipeRowOffset(88, -30)).toBe(61);
    expect(swipeRowOffset(88, 30)).toBeGreaterThan(112);
    expect(swipeRowOffset(88, 30)).toBeLessThan(115);
  });
});

describe('physical task swipe thresholds (C06)', () => {
  it('requires an armed release and responds immediately to reversal', () => {
    expect(taskRelease(87.99)).toBeNull();
    expect(taskRelease(88)).toBe('complete');
    expect(taskRelease(-88)).toBe('details');
    expect(taskRelease(-118.8, true)).toBeNull();
    expect(taskRelease(taskOffset(taskOffset(0, 300), -40))).toBeNull();
    expect(taskRelease(taskOffset(0, 97))).toBeNull();
    expect(taskRelease(taskOffset(0, 98))).toBe('complete');
  });
});

describe('modal tab index', () => {
  it.each([
    [2, 3, false, 0], [0, 3, true, 2], [-1, 3, false, 0],
    [-1, 3, true, 2], [1, 3, false, 2], [0, 0, false, -1],
  ])('moves from %s with %s stops and reverse=%s to %s', (current, count, reverse, expected) => {
    expect(nextTabIndex(current, count, reverse)).toBe(expected);
  });
});
