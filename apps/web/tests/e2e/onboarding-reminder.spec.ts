import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { seed, stored } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('replays 4-step onboarding, opens install hint, toggles reminder, and isolates demo mode (Task 8.4 + W08)', async ({ page }) => {
  const real = emptyBackup(1);
  real.studyItems['real-1'] = createStudyItem({ id: 'real-1', title: 'وظیفه واقعی', updatedAt: 1 });
  await seed(page, real, '/today');

  await page.getByRole('button', { name: 'تنظیمات' }).click();
  const settings = page.getByRole('dialog', { name: 'تنظیمات' });

  // Reminder switch persists
  await settings.getByRole('button', { name: /یادآوری و اعلان‌ها/ }).click();
  await settings.getByRole('switch', { name: /یادآور وظایف امروز/ }).click();

  // Onboarding replay
  await settings.getByRole('button', { name: /راهنما و درباره بجنب/ }).click();
  await settings.getByRole('button', { name: /دیدن دوبارهٔ راه‌اندازی/ }).click();
  const ob = page.getByRole('dialog', { name: 'به بجنب خوش اومدی' });
  await expect(ob).toContainText('مرحلهٔ ۱ از ۴');
  await ob.getByRole('button', { name: 'شروع کنیم' }).click();
  await expect(page.getByRole('dialog', { name: 'ظاهر بجنب رو انتخاب کن' })).toContainText('مرحلهٔ ۲ از ۴');
  await page.getByRole('dialog', { name: 'ظاهر بجنب رو انتخاب کن' }).getByRole('button', { name: 'رد کردن' }).click();
  await expect(ob).toHaveCount(0);

  // Install hint
  await settings.getByRole('button', { name: /افزودن به صفحه اصلی/ }).click();
  const hint = page.getByRole('dialog', { name: 'بجنب رو به صفحهٔ اصلی اضافه کن' });
  await expect(hint).toContainText('Safari');
  await expect(hint.getByText('Add to Home Screen', { exact: true })).toBeVisible();
  await hint.getByRole('button', { name: 'بعداً', exact: true }).click();
  await expect(hint).toHaveCount(0);

  // Demo mode isolation: enable -> disable -> real data intact!
  const demoSwitch = settings.getByRole('switch', { name: /حالت دمو/ });
  await demoSwitch.click();
  await expect(settings).toContainText('فضای نمونه فعاله');
  await demoSwitch.click();
  await expect(settings).not.toContainText('فضای نمونه فعاله');

  const db = await stored(page);
  expect(db.studyItems['real-1']?.title).toBe('وظیفه واقعی');
  expect(db.studyItems['demo-t1']).toBeUndefined();
  expect(db.preferences?.reminderEnabled).toBe(true);
});
