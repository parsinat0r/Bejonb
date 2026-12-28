import { expect, test } from '@playwright/test';

test('Pressable fires its click callback and releases immediately under reduced motion', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:4174/tests/e2e/fixtures/sheet-gestures.html');

  const button = page.getByRole('button', { name: 'دکمه آزمایشی' });
  const count = page.locator('[data-press-count]');

  await expect(button).toBeVisible();
  await expect(count).toHaveText('0');

  await button.click();
  await expect(count).toHaveText('1');

  // Let the snappy spring settle back to the natural transform.
  await expect.poll(() => button.evaluate((el) => getComputedStyle(el).transform)).toBe('none');

  const box = await button.boundingBox();
  if (!box) throw new Error('Pressable has no bounding box');

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect
    .poll(() => button.evaluate((el) => getComputedStyle(el).transform))
    .toContain('0.94');

  // Change the preference after pointerdown to exercise release-time behavior.
  // WebKit's emulated preference can change during synthesized pointer input.
  await page.evaluate(() => {
    const nativeMatchMedia = window.matchMedia.bind(window);
    window.matchMedia = (query) => {
      const match = nativeMatchMedia(query);
      if (query === '(prefers-reduced-motion: reduce)') Object.defineProperty(match, 'matches', { value: true });
      return match;
    };
  });

  // Observe the release in the browser's click event, after its pointerup handlers.
  await button.evaluate((element) => {
    element.addEventListener('click', () => {
      element.setAttribute('data-release-transform', getComputedStyle(element).transform);
      element.setAttribute('data-release-animations', String(element.getAnimations().length));
    }, { once: true });
  });
  await page.mouse.up();
  await expect(count).toHaveText('2');
  await expect(button).toHaveAttribute('data-release-transform', 'none');
  await expect(button).toHaveAttribute('data-release-animations', '0');
});
