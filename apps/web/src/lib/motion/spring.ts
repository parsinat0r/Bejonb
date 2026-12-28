/**
 * Physics-based spring kernel. Pure math: no framework state, no DOM access.
 * Semi-implicit Euler with fixed substeps of at most 8 ms; long frames are clamped.
 */
export interface SpringConfig {
  stiffness: number;
  dampingRatio: number;
  mass?: number;
}

export const SPRING_MAX_FRAME_MS = 64;
export const SPRING_SUBSTEP_MS = 8;
export const SPRING_VALUE_EPSILON = 0.001;
export const SPRING_VELOCITY_EPSILON = 0.01;
export const SPRING_FALLBACK_EASE = 'cubic-bezier(0.2, 0, 0, 1)';

const LINEAR_STOPS = 40;
const LINEAR_SAMPLE_MS = 1000 / 240;
const LINEAR_MAX_MS = 4000;

function assertConfig(config: SpringConfig): void {
  const mass = config.mass ?? 1;
  if (
    !Number.isFinite(config.stiffness) ||
    config.stiffness <= 0 ||
    !Number.isFinite(config.dampingRatio) ||
    config.dampingRatio < 0 ||
    !Number.isFinite(mass) ||
    mass <= 0
  ) {
    throw new RangeError('SpringConfig requires stiffness > 0, dampingRatio >= 0 and mass > 0');
  }
}

export function springStep(
  value: number,
  velocity: number,
  target: number,
  config: SpringConfig,
  dtMs: number,
): { value: number; velocity: number } {
  assertConfig(config);
  if (!Number.isFinite(dtMs) || dtMs <= 0) return { value, velocity };

  const clamped = Math.min(dtMs, SPRING_MAX_FRAME_MS);
  const substeps = Math.max(1, Math.ceil(clamped / SPRING_SUBSTEP_MS));
  const h = clamped / substeps / 1000;
  const mass = config.mass ?? 1;
  const k = config.stiffness;
  const c = 2 * config.dampingRatio * Math.sqrt(k * mass);

  let x = value;
  let v = velocity;
  for (let i = 0; i < substeps; i += 1) {
    const acceleration = (-k * (x - target) - c * v) / mass;
    v += acceleration * h;
    x += v * h;
  }

  if (Math.abs(x - target) <= SPRING_VALUE_EPSILON && Math.abs(v) <= SPRING_VELOCITY_EPSILON) {
    return { value: target, velocity: 0 };
  }
  return { value: x, velocity: v };
}

export function rubberBand(distance: number, extent: number): number {
  if (!Number.isFinite(distance) || !Number.isFinite(extent) || extent <= 0 || distance === 0) return 0;
  const coefficient = 0.55;
  const ratio = (Math.abs(distance) * coefficient) / extent;
  const resisted = extent * (1 - 1 / (1 + ratio));
  return Math.sign(distance) * Math.min(resisted, extent);
}

export function shouldOpen(
  distance: number,
  velocity: number,
  threshold: number,
  velocityThreshold: number,
): boolean {
  return distance >= threshold || velocity >= velocityThreshold;
}

interface LinearSample {
  t: number;
  value: number;
}

function simulateSamples(config: SpringConfig, target: number): { samples: LinearSample[]; duration: number } {
  const samples: LinearSample[] = [{ t: 0, value: 0 }];
  let value = 0;
  let velocity = 0;
  let t = 0;
  while (t < LINEAR_MAX_MS) {
    const next = springStep(value, velocity, target, config, LINEAR_SAMPLE_MS);
    value = next.value;
    velocity = next.velocity;
    t += LINEAR_SAMPLE_MS;
    samples.push({ t, value });
    if (value === target && velocity === 0) break;
  }
  if (samples[samples.length - 1]!.value !== target) {
    samples.push({ t, value: target });
  }
  return { samples, duration: Math.max(t, LINEAR_SAMPLE_MS) };
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Converts the spring response from 0 to `target` into a CSS linear() easing.
 * Positions are normalized into the unit interval; first/last stops are exact.
 */
export function springToLinear(config: SpringConfig, target = 1): string {
  assertConfig(config);
  if (!Number.isFinite(target)) throw new RangeError('target must be a finite number');

  if (target === 0) {
    return `linear(${Array.from({ length: LINEAR_STOPS }, (_, i) => {
      const offset = round((i / (LINEAR_STOPS - 1)) * 100, 3);
      return `0 ${offset === 0 ? 0 : offset}%`;
    }).join(', ')})`;
  }

  const { samples, duration } = simulateSamples(config, target);
  const stops: string[] = [];
  let sampleIndex = 0;

  for (let i = 0; i < LINEAR_STOPS; i += 1) {
    const fraction = i / (LINEAR_STOPS - 1);
    const wantT = duration * fraction;
    while (sampleIndex < samples.length - 2 && samples[sampleIndex + 1]!.t < wantT) {
      sampleIndex += 1;
    }
    const a = samples[sampleIndex]!;
    const b = samples[Math.min(sampleIndex + 1, samples.length - 1)]!;
    let value: number;
    if (b.t > a.t) {
      const interpolation = Math.min(1, Math.max(0, (wantT - a.t) / (b.t - a.t)));
      value = a.value + (b.value - a.value) * interpolation;
    } else {
      value = b.value;
    }
    const normalized = Math.min(1, Math.max(0, value / target));
    const stopValue = i === 0 ? 0 : i === LINEAR_STOPS - 1 ? target : normalized * target;
    const offset = i === 0 ? 0 : i === LINEAR_STOPS - 1 ? 100 : round(fraction * 100, 3);
    stops.push(`${round(stopValue, 5)} ${offset}%`);
  }
  return `linear(${stops.join(', ')})`;
}

/** How long the spring physically needs to settle (ms), used as WAAPI duration. */
export function springDurationMs(config: SpringConfig, target = 1): number {
  assertConfig(config);
  if (target === 0) return 0;
  return Math.ceil(simulateSamples(config, target).duration);
}

export function supportsLinearEasing(): boolean {
  return (
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timing-function', 'linear(0 0%, 1 100%)')
  );
}

/** Prefer linear(); fall back to the standard cubic-bezier on older engines. */
export function springEasing(config: SpringConfig, target = 1): string {
  return supportsLinearEasing() ? springToLinear(config, target) : SPRING_FALLBACK_EASE;
}
