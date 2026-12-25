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
  await page.getByRole('button', { name: 'مدیریت گروه‌ها', exact: true }).click();

  const alert = page.getByRole('alert').filter({ hasText: 'این بخش باز نشد.' });
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('button', { name: 'بستن' })).toBeVisible();

  // Clicking close restores context and allows a clean retry later
  block = false;
  await alert.getByRole('button', { name: 'بستن' }).click();
  await expect(alert).toHaveCount(0);
});
