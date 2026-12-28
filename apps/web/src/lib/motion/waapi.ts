export { reducedMotion } from './motion-tokens';

/**
 * Runs a WAAPI animation and resolves when it finishes.
 * An AbortError means a newer interaction interrupted this one: swallow it.
 */
export async function play(
  element: Element,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Promise<void> {
  try {
    const animation = element.animate(keyframes, options);
    await animation.finished;
  } catch (error) {
    if ((error as { name?: string } | null)?.name === 'AbortError') return;
    throw error;
  }
}
