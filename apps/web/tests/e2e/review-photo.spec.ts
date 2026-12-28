import { expect, test } from '@playwright/test';
import { emptyBackup, firstRunPreferences } from '../../src/lib/domain/model';
import { seed, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('shows honest missing-photo fallback when attachment blob is absent on device', async ({ page }) => {
  const snapshot = emptyBackup(1);
  snapshot.errorCards['img-card'] = {
    id: 'img-card',
    subject: 'عمومی',
    question: 'نمودار فشار خون',
    note: 'پاسخ',
    attachmentName: 'missing-on-device.jpg',
    easeFactor: 2.5,
    intervalDays: 0,
    reps: 0,
    dueDate: today,
    updatedAt: 1,
    deletedAt: null,
    subjectId: null,
  };
  snapshot.preferences = { ...firstRunPreferences(), reviewBoxEnabled: true };
  await seed(page, snapshot, '/plan');
  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'مرور', exact: true }).click();
  await page.getByRole('button', { name: 'شروع مرور' }).click();
  await expect(page.getByText('عکس در این دستگاه نیست')).toBeVisible();
});
