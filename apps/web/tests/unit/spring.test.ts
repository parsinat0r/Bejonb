import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SPRING_FALLBACK_EASE,
  SPRING_MAX_FRAME_MS,
  rubberBand,
  shouldOpen,
  springEasing,
  springStep,
  springToLinear,
  supportsLinearEasing,
} from '../../src/lib/motion/spring';
import { reducedMotion, setCalmMotion, springs } from '../../src/lib/motion/motion-tokens';
import { play } from '../../src/lib/motion/waapi';

const snappy = { stiffness: 520, dampingRatio: 0.85 };
const standard = { stiffness: 380, dampingRatio: 0.85 };

afterEach(() => {
  setCalmMotion(false);
  vi.unstubAllGlobals();
});

describe('springStep', () => {
  it('satisfies the plan anchors', () => {
    expect(springStep(0, 0, 1, snappy, 16).value).toBeGreaterThan(0);
    expect(springStep(0.9, 0, 1, standard, 16).value).toBeLessThan(1.01);
  });

  it('integrates with fixed substeps no longer than 8 ms', () => {
    let value = 0;
    let velocity = 0;
    let expectedValue = 0;
    let expectedVelocity = 0;
    const config = { stiffness: 280, dampingRatio: 0.9 };
    const h = 0.008;
    const mass = 1;
    const k = config.stiffness;
    const c = 2 * config.dampingRatio * Math.sqrt(k * mass);
    // 16 ms frame must equal two exact 8 ms semi-implicit substeps.
    for (let i = 0; i < 2; i += 1) {
      const a = (-k * (expectedValue - 1) - c * expectedVelocity) / mass;
      expectedVelocity += a * h;
      expectedValue += expectedVelocity * h;
    }
    ({ value, velocity } = springStep(0, 0, 1, config, 16));
    expect(value).toBeCloseTo(expectedValue, 10);
    expect(velocity).toBeCloseTo(expectedVelocity, 10);
  });

  it('clamps a long frame accumulator instead of integrating the whole gap', () => {
    const longFrame = springStep(0, 0, 1, snappy, 10_000);
    const clamped = springStep(0, 0, 1, snappy, SPRING_MAX_FRAME_MS);
    expect(longFrame.value).toBeCloseTo(clamped.value, 10);
    expect(longFrame.velocity).toBeCloseTo(clamped.velocity, 10);
    expect(Number.isFinite(longFrame.value)).toBe(true);
    expect(longFrame.value).toBeLessThan(1);
  });

  it('settles exactly when value is within 0.001 and velocity within 0.01', () => {
    const settled = springStep(1 - 0.0005, 0.005, 1, snappy, 16);
    expect(settled).toEqual({ value: 1, velocity: 0 });
    const moving = springStep(1 - 0.02, 0.2, 1, snappy, 16);
    expect(moving.value).not.toBe(1);
    expect(moving.velocity).not.toBe(0);
  });

  it('settles after repeated frames without exploding', () => {
    let value = 0;
    let velocity = 0;
    for (let i = 0; i < 240; i += 1) {
      ({ value, velocity } = springStep(value, velocity, 1, snappy, 16));
      expect(Number.isFinite(value)).toBe(true);
    }
    expect(value).toBe(1);
    expect(velocity).toBe(0);
  });
});

describe('springToLinear', () => {
  it('starts with a zero stop and emits at least 24 monotonic stops', () => {
    const easing = springToLinear(snappy);
    expect(easing).toMatch(/^linear\(0 0%, /);
    expect(easing.endsWith(')')).toBe(true);
    const stops = easing.slice('linear('.length, -1).split(',').map((part) => part.trim());
    expect(stops.length).toBeGreaterThanOrEqual(24);
    const parsed = stops.map((stop) => {
      const [valuePart, offsetPart] = stop.split(/\s+/);
      return { value: Number(valuePart), offset: Number.parseFloat(offsetPart ?? '0') };
    });
    expect(parsed[0]).toEqual({ value: 0, offset: 0 });
    expect(parsed.at(-1)).toEqual({ value: 1, offset: 100 });
    for (let i = 0; i < parsed.length; i += 1) {
      expect(Number.isFinite(parsed[i]!.value)).toBe(true);
      expect(parsed[i]!.value).toBeGreaterThanOrEqual(0);
      expect(parsed[i]!.value).toBeLessThanOrEqual(1);
      if (i > 0) expect(parsed[i]!.offset).toBeGreaterThanOrEqual(parsed[i - 1]!.offset);
    }
  });

  it('normalizes a non-unit target and keeps it in the unit interval', () => {
    const easing = springToLinear(standard, 0.5);
    const stops = easing.slice('linear('.length, -1).split(',').map((part) => part.trim());
    const last = stops.at(-1)!;
    expect(last.endsWith('100%')).toBe(true);
    expect(Number(last.split(/\s+/)[0])).toBeCloseTo(0.5, 5);
    for (const stop of stops) {
      const value = Number(stop.split(/\s+/)[0]);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(0.5);
    }
  });

  it('keeps a cubic-bezier fallback token for browsers without linear()', () => {
    expect(SPRING_FALLBACK_EASE).toBe('cubic-bezier(0.2, 0, 0, 1)');
    expect(springs.snappy).toEqual(snappy);
    // Node has no CSS.supports, so the fallback is used.
    expect(supportsLinearEasing()).toBe(false);
    expect(springEasing(snappy)).toBe(SPRING_FALLBACK_EASE);
  });
});

describe('rubberBand and shouldOpen', () => {
  it('satisfies the plan anchors', () => {
    expect(rubberBand(80, 40)).toBeLessThan(40);
    expect(shouldOpen(0.36, 0, 0.35, 0.5)).toBe(true);
    expect(shouldOpen(0.2, 0, 0.35, 0.5)).toBe(false);
  });

  it('resists proportionally, is odd-symmetric and never exceeds the extent', () => {
    expect(rubberBand(0, 40)).toBe(0);
    expect(rubberBand(-80, 40)).toBe(-rubberBand(80, 40));
    expect(rubberBand(4, 40)).toBeGreaterThan(0);
    expect(rubberBand(4, 40)).toBeLessThan(4);
    expect(rubberBand(1_000_000, 40)).toBeLessThanOrEqual(40);
    expect(rubberBand(80, 0)).toBe(0);
  });

  it('opens on threshold or a committed velocity', () => {
    expect(shouldOpen(0.2, 0.6, 0.35, 0.5)).toBe(true);
    expect(shouldOpen(0.2, 0.5, 0.35, 0.5)).toBe(true);
    expect(shouldOpen(0.2, -0.6, 0.35, 0.5)).toBe(false);
  });
});

describe('play', () => {
  it('resolves when the animation finishes', async () => {
    const animate = vi.fn(() => ({ finished: Promise.resolve() }));
    const element = { animate } as unknown as Element;
    const keyframes: Keyframe[] = [{ transform: 'scale(0.94)' }, { transform: 'scale(1)' }];
    await expect(play(element, keyframes, { duration: 120 })).resolves.toBeUndefined();
    expect(animate).toHaveBeenCalledWith(keyframes, { duration: 120 });
  });

  it('catches AbortError when an interruption wins', async () => {
    const abort = new Error('interrupted');
    abort.name = 'AbortError';
    const element = {
      animate: () => ({ finished: Promise.reject(abort) }),
    } as unknown as Element;
    await expect(play(element, [{ opacity: 0 }, { opacity: 1 }], { duration: 180 })).resolves.toBeUndefined();
  });

  it('propagates unexpected animation errors', async () => {
    const failure = new Error('boom');
    const element = {
      animate: () => ({ finished: Promise.reject(failure) }),
    } as unknown as Element;
    await expect(play(element, [{ opacity: 0 }, { opacity: 1 }], { duration: 180 })).rejects.toBe(failure);
  });
});

describe('reducedMotion', () => {
  it('consults the media query and injected calm flag at call time', () => {
    let mediaMatches = false;
    const matchMedia = vi.fn((query: string) => ({ matches: mediaMatches, media: query }));
    vi.stubGlobal('matchMedia', matchMedia);

    expect(reducedMotion()).toBe(false);
    setCalmMotion(true);
    expect(reducedMotion()).toBe(true);
    setCalmMotion(false);
    expect(reducedMotion()).toBe(false);

    mediaMatches = true;
    expect(reducedMotion()).toBe(true);
    mediaMatches = false;
    expect(reducedMotion()).toBe(false);
    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });

  it('reports reduced motion from the media query alone when no calm flag is set', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(reducedMotion()).toBe(true);
  });
});
