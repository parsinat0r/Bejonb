import { expect, test, type Page } from '@playwright/test';

async function waitForServiceWorkerControl(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    // The first visit registers the worker after paint; one online reload makes
    // it the controller when the browser does not claim clients on activate.
    await page.reload();
  }
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
}

test('reloads /today offline from the precached shell, font and icons', async ({ context, page }) => {
  await page.goto('/today');
  await expect(page.getByRole('heading', { name: 'بجنب' })).toBeVisible();
  await waitForServiceWorkerControl(page);

  await context.setOffline(true);
  await page.reload();

  await expect(page.getByRole('heading', { name: 'بجنب' })).toBeVisible();
  await expect(page.locator('.brand-mark')).toBeVisible();
  await expect(page.getByRole('img', { name: 'نقش گام‌های حرکت' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'دکمه آزمایشی' })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.fonts.check('400 16px Estedad')))
    .toBe(true);

  await context.setOffline(false);
});

test('serves a direct /analytics request offline through the shell fallback, not a 404', async ({
  context,
  page,
}) => {
  await page.goto('/today');
  await waitForServiceWorkerControl(page);

  await context.setOffline(true);
  const response = await page.goto('/analytics');

  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'بجنب' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'دکمه آزمایشی' })).toBeVisible();

  await context.setOffline(false);
});
