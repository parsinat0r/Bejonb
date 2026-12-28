import { expect, type Locator } from '@playwright/test';

export async function visibleTarget(target: Locator) {
  await expect(target).toBeInViewport({ ratio: 1 });
  await expect.poll(() => target.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return rect.width >= 48 && rect.height >= 48 && [0.25, 0.5, 0.75].every((fraction) =>
      element.contains(document.elementFromPoint(rect.left + rect.width * fraction, rect.top + rect.height / 2)));
  })).toBe(true);
}
