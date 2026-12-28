import { expect, test } from '@playwright/test';

test.use({
  timezoneId: 'Asia/Tehran',
  viewport: { width: 390, height: 844 },
  storageState: { cookies: [], origins: [] },
});

test('fresh launch presents skippable 4-step setup with live theme choices (C17)', async ({ page }) => {
  await page.goto('/today');
  const dialog = page.getByRole('dialog', { name: 'به بجنب خوش اومدی' });
  await expect(dialog).toBeVisible({ timeout: 10000 });
  await expect(dialog).toContainText('مرحلهٔ ۱ از ۴');

  await dialog.getByRole('button', { name: 'شروع کنیم' }).click();
  await expect(page.getByRole('dialog', { name: 'ظاهر بجنب رو انتخاب کن' })).toBeVisible();
  await page.getByRole('radio', { name: 'تیره' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('button', { name: 'مرحلهٔ بعد' }).click();
  await expect(page.getByRole('dialog', { name: 'کدوم ابزارها به کارت میاد؟' })).toBeVisible();
  await page.getByRole('button', { name: 'مرحلهٔ بعد' }).click();
  await expect(page.getByRole('dialog', { name: 'همه‌چیز آماده‌ست' })).toBeVisible();
  await page.getByRole('button', { name: 'ورود با برنامهٔ خالی' }).click();
  await expect(page.getByRole('dialog', { name: 'همه‌چیز آماده‌ست' })).toHaveCount(0);

  // Reload should treat workspace as returning and NOT reopen setup automatically.
  await page.reload();
  await page.waitForTimeout(1500);
  await expect(page.getByRole('dialog', { name: 'به بجنب خوش اومدی' })).toHaveCount(0);
});

test('delayed setup skip still starts the Today tour after idle without reload', async ({ page }) => {
  await page.goto('/today');
  const dialog = page.getByRole('dialog', { name: 'به بجنب خوش اومدی' });
  await expect(dialog).toBeVisible({ timeout: 10000 });
  // Wait past the 800ms tour delay while setup is still open.
  await page.waitForTimeout(3000);
  await dialog.getByRole('button', { name: 'رد کردن' }).click();
  await expect(dialog).toHaveCount(0);

  // Today tour must start on its own after idle without a reload.
  await expect(page.locator('.spotlight-layer[role="dialog"]')).toBeVisible({ timeout: 5000 });
});
