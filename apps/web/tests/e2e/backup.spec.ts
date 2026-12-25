import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { emptyBackup } from '../../src/lib/domain/model';
import { seed, stored } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

const v3Path = resolve(process.cwd(), 'tests/fixtures/android/backup-v3.json');

test('previews Android v3 backup, warns about preferences, merges atomically, and rejects malformed files (Task 8.3)', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
  });
  await seed(page, emptyBackup(1), '/today');

  await page.getByRole('button', { name: 'تنظیمات' }).click();
  const settings = page.getByRole('dialog', { name: 'تنظیمات' });
  await settings.getByRole('button', { name: /داده‌ها و حریم خصوصی/ }).click();

  await expect(settings).toContainText('عکس‌ها و کلید دستیار توی فایل نیستن.');

  // Reject malformed file without mutating state
  const input = settings.locator('input[type="file"]');
  await input.setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{bad json'),
  });
  await expect(settings).toContainText('فایل پشتیبان معتبر نیست.');

  // Import valid Android v3 fixture with explicit mode choice
  await input.setInputFiles(v3Path);
  const preview = page.getByRole('dialog', { name: 'پیش‌نمایش بازیابی' });
  await expect(preview).toBeVisible();
  await expect(preview).toContainText('تنظیمات فایل هم اعمال می‌شن.');

  await expect(preview.getByRole('button', { name: 'یک روش انتخاب کن' })).toBeDisabled();

  await preview.getByRole('radio', { name: /ادغام/ }).click();
  const confirm = preview.getByRole('button', { name: 'ادغام کن' });
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(preview).toHaveCount(0);

  const db = await stored(page);
  expect(db.studyItems['item-1']?.title).toBe('مرور فصل اول');
  expect(db.preferences?.dailyFocusGoalMinutes).toBe(90);

  const pendingDownload = page.waitForEvent('download');
  await settings.getByRole('button', { name: 'ذخیره فایل', exact: true }).click();
  const download = await pendingDownload;
  const file = await download.path();
  expect(file).not.toBeNull();
  const wire: unknown = JSON.parse(await readFile(file!, 'utf8'));
  expect(wire).toMatchObject({ schemaVersion: 3, studyItems: { 'item-1': { title: 'مرور فصل اول' } } });
  expect(JSON.stringify(wire)).not.toMatch(/tour:v1:|install:v1/);
});
