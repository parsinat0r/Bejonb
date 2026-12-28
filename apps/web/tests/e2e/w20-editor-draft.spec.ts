import { expect, test } from '@playwright/test';
import { emptyBackup } from '../../src/lib/domain/model';
import { seed } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('protects dirty task draft on dismiss, shows P4 عادی, and unifies select height (W20)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');

  // Verify Today native select is styled >= 48px high
  const selectBox = await page.getByLabel('فیلتر گروه').boundingBox();
  expect(selectBox?.height ?? 0).toBeGreaterThanOrEqual(48);

  await page.getByRole('button', { name: 'افزودن وظیفه' }).first().click();
  const dialog = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  const details = dialog.locator('summary').filter({ hasText: 'جزئیات' });
  await expect(details).toContainText('اولویت عادی');
  await details.click();
  await expect(dialog.getByRole('button', { name: 'اولویت: عادی' })).toBeVisible();

  // Type draft then attempt close -> shows discard confirmation
  await dialog.getByLabel('عنوان وظیفه').fill('پیش‌نویس مهم');
  await dialog.getByRole('button', { name: 'بستن' }).click();
  await expect(dialog.getByText('تغییرات ذخیره نشده.')).toBeVisible();

  // Continue editing preserves text
  await dialog.getByRole('button', { name: 'ادامه ویرایش' }).click();
  await expect(dialog.getByLabel('عنوان وظیفه')).toHaveValue('پیش‌نویس مهم');

  // Explicit discard closes cleanly
  await dialog.getByRole('button', { name: 'بستن' }).click();
  await dialog.getByRole('button', { name: 'صرف‌نظر' }).click();
  await expect(dialog).toHaveCount(0);
});
