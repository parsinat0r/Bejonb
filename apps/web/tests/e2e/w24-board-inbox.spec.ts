import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('shows undated inbox on default TODAY board and transitions one-off to IN_PROGRESS with undo (W24)', async ({ page }) => {
  const snap = emptyBackup(1);
  snap.studyItems['inbox-1'] = createStudyItem({
    id: 'inbox-1', title: 'ایده بی‌تاریخ', scheduledDate: null, estimatedMinutes: 15,
  });
  snap.studyItems['todo-1'] = createStudyItem({
    id: 'todo-1', title: 'تمرین جبر', scheduledDate: today, estimatedMinutes: 30,
  });
  await seed(page, snap, '/plan');

  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'برد', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'نمای برنامه' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'صندوق' }).getByText('ایده بی‌تاریخ')).toBeVisible();

  const todoCol = page.getByRole('region', { name: 'برای انجام' });
  await expect(todoCol.getByText('ایده بی‌تاریخ')).toHaveCount(0);
  await todoCol.getByRole('button', { name: 'شروع: تمرین جبر' }).click();

  await expect(page.getByRole('region', { name: 'در حال انجام' }).getByText('تمرین جبر')).toBeVisible();
  await expect.poll(async () => (await stored(page)).studyItems['todo-1']?.status).toBe('IN_PROGRESS');

  await page.getByRole('button', { name: 'بازگردانی' }).click();
  await expect(page.getByRole('region', { name: 'برای انجام' }).getByText('تمرین جبر')).toBeVisible();
});
