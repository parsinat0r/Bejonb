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

  // Reduced motion is consulted at pointerup time, with no reload.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect
    .poll(() => page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches))
    .toBe(true);

  const box = await button.boundingBox();
  if (!box) throw new Error('Pressable has no bounding box');

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect
    .poll(() => button.evaluate((el) => getComputedStyle(el).transform))
    .toContain('0.94');

  await page.mouse.up();

  // With reduced motion the pressed scale is undone in the same tick: no spring runs.
  const transformAfterRelease = await button.evaluate((el) => getComputedStyle(el).transform);
  expect(transformAfterRelease).toBe('none');
  await expect(count).toHaveText('2');
});
