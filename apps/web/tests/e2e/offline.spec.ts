import { expect, test, type Page } from '@playwright/test';
import { seed, stored } from './fixtures/plan-snapshot';
import { buildRichSnapshot } from './fixtures/visual-parity';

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
  await expect(page.locator('.ph-mark').first()).toBeVisible();
  await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه' }).click();
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill('مطالعهٔ آفلاین');
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editor).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.tab-panel[data-active="true"] [data-today-row]').filter({ hasText: 'مطالعهٔ آفلاین' })).toBeVisible();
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
  await expect(page.getByRole('heading', { name: 'آمار' })).toBeVisible();

  await context.setOffline(false);
});

test('recovers active Focus and opens a due Review card after an offline relaunch (R18)', async ({ context, page }) => {
  await seed(page, buildRichSnapshot(), '/today');
  await waitForServiceWorkerControl(page);

  await page.getByRole('button', { name: 'تمرکز آزاد', exact: true }).click();
  await page.getByRole('dialog', { name: 'شروع تمرکز' }).getByRole('button', { name: 'شروع', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'تمرکز', exact: true })).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('region', { name: 'نوار تمرکز فعال' })).toBeVisible();
  await page.getByRole('link', { name: 'برنامه‌ریز', exact: true }).click();
  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'مرور', exact: true }).click();
  await page.getByRole('button', { name: 'شروع مرور' }).click();
  await expect(page.getByRole('region', { name: 'جلسه مرور' })).toContainText('تفاوت میتوز و میوز چیست؟');
  expect(Object.keys((await stored(page)).studySessions)).toHaveLength(1);
});
