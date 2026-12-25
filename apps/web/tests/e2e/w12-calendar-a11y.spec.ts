import { expect, test } from '@playwright/test';
import { createStudyItem, emptyBackup } from '../../src/lib/domain/model';
import { seed, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('calendar uses semantic week rows, 48px targets, and single tab stop (W12)', async ({ page }) => {
  const snap = emptyBackup(1);
  snap.studyItems['w12-1'] = createStudyItem({
    id: 'w12-1',
    title: 'مطالعه فیزیک',
    scheduledDate: today,
    estimatedMinutes: 30,
  });
  await seed(page, snap, '/calendar');

  const grid = page.getByRole('grid', { name: 'جدول ماه' });
  const weekRows = grid.locator('.cal-cells[role="row"]');
  const rowCount = await weekRows.count();
  expect(rowCount).toBeGreaterThanOrEqual(4);
  expect(rowCount).toBeLessThanOrEqual(6);

  // Single roving tab stop inside the grid
  await expect(grid.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1);

  // All header pills, legend chips, and calendar cells >= 48px tall
  const heights = await page.locator('.cal-pill, .cal-chip, .cal-cell').evaluateAll(
    (els) => els.map((el) => el.getBoundingClientRect().height),
  );
  for (const h of heights) expect(h).toBeGreaterThanOrEqual(48);

  // DaySheet toggle and actions >= 48px tall
  await grid.locator(`[role="gridcell"][data-date="${today}"]`).click();
  const dialog = page.getByRole('dialog');
  const dayHeights = await dialog.locator('.day-task-toggle, .day-add, .day-export, .day-task-del').evaluateAll(
    (els) => els.map((el) => el.getBoundingClientRect().height),
  );
  for (const h of dayHeights) expect(h).toBeGreaterThanOrEqual(48);
});
