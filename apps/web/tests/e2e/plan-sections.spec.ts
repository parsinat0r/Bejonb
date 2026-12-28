import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { seed, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('puts today, upcoming and inbox first with quiet views sheet and logbook (C10)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/plan');
  const secBar = page.getByRole('group', { name: 'بخش‌های برنامه' });
  await expect(secBar.getByRole('button', { name: 'امروز', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('برای امروز چیزی نچیدی.')).toBeVisible();

  await secBar.getByRole('button', { name: 'روزهای بعد', exact: true }).click();
  await expect(page.getByText('هفت روز پیش رو خالیه.')).toBeVisible();

  await secBar.getByRole('button', { name: /صندوق/ }).click();
  await expect(page.getByText('صندوقت خالیه. وظایف بدون تاریخ اینجا میان.')).toBeVisible();

  const snap = emptyBackup(1);
  snap.studyItems.t1 = createStudyItem({ id: 't1', title: 'کار امروز', scheduledDate: today, estimatedMinutes: 25 });
  snap.studyItems.u1 = createStudyItem({ id: 'u1', title: 'کار فردا', scheduledDate: '2026-12-25', estimatedMinutes: 30 });
  snap.studyItems.i1 = createStudyItem({ id: 'i1', title: 'ایده صندوق', scheduledDate: null, estimatedMinutes: 15 });
  snap.studyItems.d1 = createStudyItem({ id: 'd1', title: 'تمام‌شده دیروز', scheduledDate: '2026-12-23', status: 'DONE' });
  snap.itemCompletions['d1|ONCE'] = {
    itemId: 'd1', occurrenceDate: 'ONCE', done: true, actualMinutes: 20, completedAt: 1000, updatedAt: 1000, deletedAt: null,
  };
  await seed(page, snap, '/plan');

  await secBar.getByRole('button', { name: 'امروز', exact: true }).click();
  const firstRow = page.locator('.tab-panel[data-active="true"] [data-today-row]').first();
  await expect(firstRow).toBeVisible();
  expect((await firstRow.boundingBox())!.y).toBeLessThanOrEqual(320);

  await secBar.getByRole('button', { name: 'روزهای بعد', exact: true }).click();
  await expect(page.getByText('کار فردا')).toBeVisible();

  await secBar.getByRole('button', { name: /صندوق/ }).click();
  await expect(page.getByText('ایده صندوق')).toBeVisible();

  // Views sheet opens logbook and burnup on demand.
  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  const views = page.getByRole('dialog', { name: 'نمای برنامه' });
  await views.getByRole('button', { name: 'انجام‌شده‌ها', exact: true }).click();
  await expect(views).toHaveCount(0);
  await expect(page.getByText('تمام‌شده دیروز')).toBeVisible();
  await page.getByRole('button', { name: 'برگشت به فهرست', exact: true }).click();
  await expect(secBar).toBeVisible();

  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await views.getByRole('button', { name: 'پیشرفت تجمعی', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'پیشرفت تجمعی' })).toBeVisible();
});
