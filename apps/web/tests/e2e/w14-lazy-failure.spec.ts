import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });

test('recovers failed lazy sheet import with retry and close (W14)', async ({ page }) => {
  let block = true;
  await page.route(/SubjectManagerSheet-.*\.js/, async (route) => {
    if (block) {
      await route.fulfill({ status: 503, contentType: 'text/javascript', body: '' });
      return;
    }
    await route.continue();
  });

  await page.goto('/today');
  await page.getByRole('button', { name: 'تنظیمات', exact: true }).click();
  const settings = page.getByRole('dialog', { name: 'تنظیمات' });
  await settings.getByRole('button', { name: /امروز و برنامه‌ریزی/ }).click();
  await settings.getByRole('button', { name: /^گروه‌ها/ }).click();

  const alert = page.getByRole('alert').filter({ hasText: 'این بخش باز نشد.' });
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('button', { name: 'بستن' })).toBeVisible();

  // Close restores focus to the control that opened the sheet.
  block = false;
  await alert.getByRole('button', { name: 'بستن' }).click();
  await expect(alert).toHaveCount(0);
});

test('keeps route load errors local when switching tabs mid-load (R18)', async ({ page }, testInfo) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  const requests: { url: string; resourceType: string; tab: string }[] = [];
  let release!: () => void;
  const clearWait = new Promise<void>((resolve) => { release = resolve; });

  await page.route(/\/assets\/Plan-[^/]+\.js(?:\?.*)?$/, async (route) => {
    requests.push({
      url: route.request().url(),
      resourceType: route.request().resourceType(),
      tab: new URL(page.url()).pathname,
    });
    try {
      if (requests.length === 1) {
        await clearWait;
        await route.fulfill({ status: 503, contentType: 'text/javascript', body: '' });
      } else {
        await route.continue();
      }
    } catch (error) {
      if (!page.isClosed()) throw error;
    }
  });

  try {
    // WebKit can delay load until we release the intentionally stalled Plan script.
    await page.goto('/plan', { waitUntil: 'domcontentloaded' });
    await expect.poll(() => requests.length).toBe(1);
    await page.getByRole('link', { name: 'امروز', exact: true }).click();
    await expect(page).toHaveURL(/\/today$/);
    release();
    await expect(page.getByRole('alert').filter({ hasText: 'این بخش باز نشد.' })).toHaveCount(0);

    await page.getByRole('link', { name: 'برنامه‌ریز', exact: true }).click();
    const plan = page.locator('.tab-panel[data-active="true"]');
    const error = plan.getByRole('alert').filter({ hasText: 'این بخش باز نشد.' });
    await expect(error).toBeVisible();
    await error.getByRole('button', { name: 'تلاش دوباره' }).click();
    await expect(plan.getByRole('group', { name: 'بخش‌های برنامه' })).toBeVisible();
    expect(pageErrors).toEqual([]);
  } finally {
    release();
    await testInfo.attach('chunk-requests', {
      contentType: 'application/json',
      body: JSON.stringify({ requests, pageErrors }),
    });
  }
});
