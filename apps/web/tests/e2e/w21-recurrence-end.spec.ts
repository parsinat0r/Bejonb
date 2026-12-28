import { expect, test } from '@playwright/test';
import { emptyBackup } from '../../src/lib/domain/model';
import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('validates recurrence end date and explains hourly repeat expectation (W21)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');
  await page.getByRole('button', { name: 'افزودن وظیفه' }).first().click();
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await editor.getByLabel('عنوان وظیفه').fill('آب خوردن');
  await editor.locator('summary').filter({ hasText: 'جزئیات' }).click();
  await editor.getByRole('button', { name: /تکرار/ }).click();

  const rec = page.getByRole('dialog', { name: 'تکرار' });
  await rec.getByLabel('نوع تکرار').selectOption('DAILY');
  await rec.getByLabel(/هر چند ساعت/).fill('2');
  await expect(rec.getByText('هر روز یک بار در برنامه می‌بینی. اعلان ساعتی نداری.')).toBeVisible();

  // Reject end date before today (2026-12-23 < 2026-12-24)
  await rec.getByLabel(/پایان تکرار/).fill('2026-12-23');
  await expect(rec.getByText('تاریخ پایان نباید قبل از تاریخ شروع باشه.')).toBeVisible();
  await expect(rec.getByRole('button', { name: 'تایید' })).toBeDisabled();

  // Accept inclusive end date 2026-12-28
  await rec.getByLabel(/پایان تکرار/).fill('2026-12-28');
  await rec.getByRole('button', { name: 'تایید' }).click();
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  await expect(editor).toHaveCount(0);

  const db = await stored(page);
  const item = Object.values(db.studyItems)[0];
  expect(item?.scheduledDate).toBe(today);
  expect(item?.recurrence).toMatchObject({ type: 'DAILY', intervalHours: 2, endDate: '2026-12-28' });
});
