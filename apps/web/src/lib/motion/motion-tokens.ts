import type { SpringConfig } from './spring';

export type { SpringConfig };

/** Physics tokens mirrored in src/lib/theme/tokens.generated.css. */
export const springs = {
  snappy: { stiffness: 520, dampingRatio: 0.85 },
  standard: { stiffness: 380, dampingRatio: 0.85 },
  gentle: { stiffness: 280, dampingRatio: 0.9 },
  playful: { stiffness: 600, dampingRatio: 0.65 },
} as const satisfies Record<string, SpringConfig>;

export const durations = {
  dur1: 120,
  dur2: 180,
  dur3: 260,
  dur4: 420,
} as const;

let calmMotion = false;

/** Injected by the live settings/theme task (Task 8.1); never cached into reducedMotion(). */
export function setCalmMotion(enabled: boolean): void {
  calmMotion = enabled;
}

/**
 * Consulted at call time: combines prefers-reduced-motion with the app's calm flag.
 * Do not cache the result at startup.
 */
export function reducedMotion(): boolean {
  const media =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return calmMotion || media;
}
