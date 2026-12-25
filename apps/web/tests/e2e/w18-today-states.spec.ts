import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { seed, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('hides 0/0 progress on empty day and avoids congratulating nonexistent P1 work (W18)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');
  await expect(page.getByText('ضروری‌ها: ۰ / ۰')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'برای این روز وظیفه‌ای برنامه‌ریزی نشده' })).toBeVisible();

  const p4Snap = emptyBackup(1);
  p4Snap.studyItems['p4-1'] = createStudyItem({
    id: 'p4-1', title: 'مطالعه آزاد', scheduledDate: today, priority: 'P4', estimatedMinutes: 20,
  });
  await seed(page, p4Snap, '/today');
  await page.getByRole('button', { name: 'فقط ضروری‌ها' }).click();
  await expect(page.getByRole('heading', { name: 'برای این روز وظیفه ضروری نداری' })).toBeVisible();
  await page.getByRole('button', { name: 'نمایش همه وظایف' }).click();
  await expect(page.getByRole('region', { name: 'وظایف' }).getByText('مطالعه آزاد')).toBeVisible();
});
