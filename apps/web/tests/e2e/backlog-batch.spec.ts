import { expect, test, type Locator, type Page } from '@playwright/test';
import { emptyBackup, createStudyItem } from '../../src/lib/domain/model';
import { formatJalali } from '../../src/lib/domain/date/jalali';
import { daily, override } from '../fixtures/plan-input';
import { seed, stored, today } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });
const target = '2026-12-25';
const overdue = '2026-12-23';
const week = async (page: Page) => {
  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'هفته', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'نمای برنامه' })).toHaveCount(0);
};
const bar = (page: Page) => page.getByRole('region', { name: 'انتخاب گروهی' });
const tasks = () => {
  const snapshot = emptyBackup(1);
  snapshot.studyItems.a = createStudyItem({ id: 'a', title: 'جزوه زیست', scheduledDate: today, estimatedMinutes: 25 });
  snapshot.studyItems.b = createStudyItem({ id: 'b', title: 'تمرین فیزیک', scheduledDate: today, estimatedMinutes: 30 });
  return snapshot;
};

async function press(page: Page, task: Locator, move?: (x: number, y: number) => Promise<void>) {
  await expect(task).toBeVisible();
  await task.evaluate(async (element) => {
    element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    // Deliver the preparation scroll before the row starts listening for drag cancellation.
    await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
  });
  let point: { x: number; y: number } | null = null;
  await expect.poll(async () => {
    point = await task.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      const center = { x: x + width / 2, y: y + height / 2 };
      return element.contains(document.elementFromPoint(center.x, center.y)) ? center : null;
    });
    return point;
  }).not.toBeNull();
  const { x, y } = point!;
  await page.mouse.move(x, y);
  await page.mouse.down();
  if (move) await move(x, y);
  await page.waitForTimeout(600);
  await page.mouse.up();
}

async function pickTarget(page: Page, date = target) {
  const sheet = page.getByRole('dialog', { name: 'انتقال گروهی' });
  await bar(page).getByRole('button', { name: 'انتقال گروهی' }).click();
  const input = sheet.getByRole('textbox', { name: 'تاریخ شمسی' });
  await input.fill(formatJalali(date, 'numeric'));
  await input.press('Enter');
  return sheet;
}

test('moves two selected tasks to a reviewed date and restores both with one undo', async ({ page }) => {
  await seed(page, tasks());
  await week(page);
  const firstTask = page.locator(`.tab-panel[data-active="true"] [data-plan-day="${today}"] [data-today-row]`).getByText('جزوه زیست');
  await expect(firstTask).toBeVisible();
  await press(page, firstTask);
  await expect(bar(page)).toContainText('۱ وظیفه');
  await page.getByRole('button', { name: 'انتخاب وظیفه: تمرین فیزیک' }).click();
  await expect(bar(page)).toContainText('۲ وظیفه');
  const sheet = await pickTarget(page);
  await page.goBack();
  await expect(sheet).toHaveCount(0);
  await expect(bar(page)).toContainText('۲ وظیفه');
  expect((await stored(page)).studyItems.a?.scheduledDate).toBe(today);
  await pickTarget(page);
  await expect(sheet).toContainText('۵۵ دقیقه');
  await expect(sheet).toContainText(formatJalali(target, 'short'));
  await expect.poll(async () => (await stored(page)).studyItems.a?.scheduledDate).toBe(today);
  await sheet.getByRole('button', { name: 'اعمال انتقال' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(bar(page)).toHaveCount(0);
  const targetDay = page.locator(`[data-plan-day="${target}"]`);
  await expect(targetDay).toContainText('جزوه زیست');
  await expect(targetDay).toContainText('تمرین فیزیک');
  await expect(page.getByText('انتقال گروهی انجام شد')).toBeVisible();
  const snackbar = page.locator('.snackbar');
  await expect(snackbar).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const background = await snackbar.evaluate((element) => getComputedStyle(element).backgroundColor);
  await expect(snackbar.getByRole('status')).not.toHaveCSS('color', background);
  await expect(snackbar.getByRole('button', { name: 'بازگردانی' })).not.toHaveCSS('color', background);
  await page.getByRole('button', { name: 'بازگردانی' }).click();
  const fromDay = page.locator(`[data-plan-day="${today}"]`);
  await expect(fromDay).toContainText('جزوه زیست');
  await expect(fromDay).toContainText('تمرین فیزیک');
  await expect(page.getByRole('button', { name: 'بازگردانی' })).toHaveCount(0);
});

test('previews per-day recovery minutes, cancels cleanly, and applies only tasks that fit', async ({ page }, testInfo) => {
  const snapshot = tasks();
  const storedSource = '2026-12-22';
  snapshot.studyItems.a = { ...snapshot.studyItems.a!, scheduledDate: storedSource, legacyTaskId: 7 };
  snapshot.dayOverrides[storedSource] = override(storedSource, { movedTasks: { 7: overdue } });
  snapshot.studyItems.b = { ...snapshot.studyItems.b!, scheduledDate: overdue, estimatedMinutes: 500 };
  snapshot.dayOverrides[today] = override(today, { customCapMinutes: 0 });
  await seed(page, snapshot);
  await week(page);
  await page.getByRole('button', { name: 'قدم بعدی: جزوه زیست' }).click();
  const editor = page.getByRole('dialog', { name: 'ویرایش وظیفه' });
  await expect(editor.getByRole('textbox', { name: 'عنوان وظیفه' })).toHaveValue('جزوه زیست');
  await editor.getByRole('button', { name: 'بستن', exact: true }).click();
  await expect(editor).toHaveCount(0);
  const button = page.getByRole('button', { name: /ساماندهی · همه گروه‌ها/ });
  const sheet = page.getByRole('dialog', { name: 'ساماندهی وظایف' });
  await button.click();
  await expect(sheet).toContainText('عقب‌افتاده');
  await expect(sheet).toContainText('۲۵ دقیقه');
  await expect(sheet).toContainText('تاریخ مناسبی پیدا نشد');
  await sheet.getByRole('button', { name: 'انصراف' }).click();
  await expect(sheet).toHaveCount(0);
  expect((await stored(page)).studyItems.a?.scheduledDate).toBe(storedSource);
  await button.click();
  await page.goBack();
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/\/plan$/);
  expect((await stored(page)).studyItems.a?.scheduledDate).toBe(storedSource);
  await button.click();
  await expect(sheet).toContainText(formatJalali(overdue, 'short'));
  await page.screenshot({ path: testInfo.outputPath('recovery-preview.png'), animations: 'disabled', scale: 'css' });
  await sheet.getByRole('button', { name: 'اعمال پیشنهادها' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByText('ساماندهی انجام شد')).toBeVisible();
  const after = await stored(page);
  expect(after.studyItems.a?.scheduledDate).toBe(target);
  expect(after.studyItems.b?.scheduledDate).toBe(overdue);
  const relocated = page.locator(`[data-plan-day="${target}"]`).getByText('جزوه زیست');
  await relocated.scrollIntoViewIfNeeded();
  await expect(relocated).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath('recovery-applied.png'), animations: 'disabled', scale: 'css' });
});

test('cancels drag, scroll, and pointer cancellation and clears stale selection on Back or date change', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seed(page, tasks());
  const task = page.locator('.tab-panel[data-active="true"] [data-today-row]').getByText('جزوه زیست');
  await press(page, task, (x, y) => page.mouse.move(x + 9, y));
  await expect(bar(page)).toHaveCount(0);
  await press(page, task, (x, y) => page.mouse.move(x, y + 34));
  await expect(bar(page)).toHaveCount(0);
  await press(page, task, () => task.evaluate((element) => { element.dispatchEvent(new Event('scroll')); }));
  await expect(bar(page)).toHaveCount(0);
  await task.evaluate((element) => {
    element.addEventListener('pointerdown', (event) => {
      const row = element.closest('.swipe-foreground')!;
      setTimeout(() => row.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: (event as PointerEvent).pointerId })), 10);
    }, { once: true });
  });
  await press(page, task);
  await expect(bar(page)).toHaveCount(0);
  await press(page, task, (x, y) => page.mouse.move(x + 3, y));
  await expect(bar(page)).toContainText('۱ وظیفه');
  await page.goBack();
  await expect(bar(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/plan$/);
  await press(page, task);
  await expect(bar(page)).toBeVisible();
  await page.getByRole('button', { name: 'تاریخ برنامه' }).click();
  const picker = page.getByRole('dialog', { name: 'انتخاب تاریخ' });
  const input = picker.getByRole('textbox', { name: 'تاریخ شمسی' });
  await input.fill(formatJalali(target, 'numeric'));
  await input.press('Enter');
  await expect(picker).toHaveCount(0);
  await expect(bar(page)).toHaveCount(0);
  await week(page);
  await press(page, task);
  await expect(bar(page)).toBeVisible();
  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'برد', exact: true }).click();
  await expect(bar(page)).toHaveCount(0);
  await press(page, task);
  await expect(bar(page)).toBeVisible();
  await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
  await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('button', { name: 'همه', exact: true }).click();
  await expect(bar(page)).toHaveCount(0);
  expect((await stored(page)).studyItems.a?.scheduledDate).toBe(today);
});

test('uses the shared recurring scope and disables a conflicting broad move', async ({ page }) => {
  const snapshot = tasks();
  snapshot.studyItems.a = { ...snapshot.studyItems.a!, recurrence: daily };
  snapshot.itemCompletions['a|' + target] = {
    itemId: 'a', occurrenceDate: target, done: true, completedAt: 1, updatedAt: 1, deletedAt: null, actualMinutes: 15,
  };
  await seed(page, snapshot);
  await week(page);
  const current = page.locator(`[data-plan-day="${today}"]`);
  await press(page, current.getByText('جزوه زیست'));
  await current.getByRole('button', { name: 'انتخاب وظیفه: تمرین فیزیک' }).click();
  const sheet = await pickTarget(page, '2026-12-26');
  await sheet.getByRole('button', { name: 'اعمال انتقال' }).click();
  const scope = page.getByRole('dialog', { name: 'دامنه انتقال' });
  await expect(scope.getByRole('button', { name: 'این بار و بعدی‌ها' })).toBeDisabled();
  await expect(scope.getByRole('button', { name: 'همه‌ی موارد' })).toBeDisabled();
  await scope.getByRole('button', { name: 'فقط همین یک بار' }).click();
  await expect(scope).toHaveCount(0);
  await expect(bar(page)).toHaveCount(0);
  const after = await stored(page);
  expect(after.studyItems.a?.recurrence?.skippedDates).toEqual([today]);
  expect(after.studyItems.b?.scheduledDate).toBe('2026-12-26');
  expect(after.itemCompletions['a|' + target]?.actualMinutes).toBe(15);
});

test('keeps task selection, undo and the minimized timer independently reachable', async ({ page }) => {
  await seed(page, tasks(), '/today');
  await page.getByRole('button', { name: 'تمرکز آزاد', exact: true }).click();
  await page.getByRole('dialog', { name: 'شروع تمرکز' }).getByRole('button', { name: 'شروع', exact: true }).click();
  await page.getByRole('button', { name: 'کوچک کردن' }).click();
  const mini = page.getByRole('region', { name: 'نوار تمرکز فعال' });

  await page.getByRole('link', { name: 'برنامه‌ریز', exact: true }).click();
  const active = page.locator('.tab-panel[data-active="true"]');
  await active.locator('[data-today-row]').filter({ hasText: 'تمرین فیزیک' }).locator('.completion').click();
  await press(page, active.locator('[data-today-row]').getByText('جزوه زیست'));
  const snackbar = page.locator('.snackbar');
  await expect(snackbar.getByRole('button', { name: 'بازگردانی' })).toBeVisible();
  await expect.poll(async () => {
    const [undo, selection, timer] = await Promise.all([snackbar.boundingBox(), bar(page).boundingBox(), mini.boundingBox()]);
    return undo && selection && timer
      ? Math.min(selection.y - undo.y - undo.height, timer.y - selection.y - selection.height)
      : -Infinity;
  }).toBeGreaterThanOrEqual(7.5);
  await snackbar.getByRole('button', { name: 'بازگردانی' }).click();
  await expect(snackbar).toHaveCount(0);
  await expect(bar(page)).toBeVisible();
  await expect(mini).toBeVisible();
});

test('keeps recovery actions reachable while a long proposal list scrolls', async ({ page }) => {
  const snapshot = emptyBackup(1);
  for (let index = 0; index < 14; index++) {
    const id = `overdue-${index}`;
    snapshot.studyItems[id] = createStudyItem({ id, title: `مرور فصل ${index}`, scheduledDate: overdue, estimatedMinutes: 10 });
  }
  await seed(page, snapshot);
  await page.getByRole('button', { name: /ساماندهی/ }).click();
  const sheet = page.getByRole('dialog', { name: 'ساماندهی وظایف' });
  const body = sheet.locator('.sheet-body');
  const apply = sheet.getByRole('button', { name: 'اعمال پیشنهادها' });
  await expect(apply).toBeInViewport({ ratio: 1 });
  await expect.poll(() => body.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeGreaterThan(0);
  await body.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await expect(apply).toBeInViewport({ ratio: 1 });
  await sheet.getByRole('button', { name: 'لغو همه' }).click();
  await expect(apply).toBeDisabled();
  await sheet.getByRole('checkbox').first().check();
  await expect(apply).toBeEnabled();
  await sheet.getByRole('button', { name: 'انصراف' }).click();
  await expect(sheet).toHaveCount(0);
  expect(Object.values((await stored(page)).studyItems).every(({ scheduledDate }) => scheduledDate === overdue)).toBe(true);
});
