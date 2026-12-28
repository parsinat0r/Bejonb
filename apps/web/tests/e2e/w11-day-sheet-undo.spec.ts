import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('pauses undo timer while DaySheet is open beyond 6s and allows undo on close (W11)', async ({ page }) => {
  await page.clock.install();
  const snap = emptyBackup(1);
  snap.studyItems['w11-1'] = createStudyItem({
    id: 'w11-1',
    title: 'مرور شیمی',
    scheduledDate: today,
    estimatedMinutes: 20,
  });
  await seed(page, snap, '/calendar');

  await page.locator(`[role="gridcell"][data-date="${today}"]`).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  await dialog.getByRole('button', { name: 'تکمیل وظیفه: مرور شیمی' }).click();
  await expect(dialog.getByRole('button', { name: 'برگرداندن مرور شیمی' })).toBeVisible();

  // Leave DaySheet open past the 6s undo timeout
  await page.clock.runFor(7500);

  await dialog.getByRole('button', { name: 'بستن' }).click();
  await expect(dialog).toHaveCount(0);

  // Undo snackbar must still be reachable and revert the toggle
  const undoBtn = page.getByRole('button', { name: 'بازگردانی' });
  await expect(undoBtn).toBeVisible();
  await undoBtn.click();

  await page.waitForTimeout(300);
  const db = await stored(page);
  const comp = Object.values(db.itemCompletions).find((c) => c.itemId === 'w11-1');
  expect(comp?.status ?? 'TODO').toBe('TODO');
});
