import { expect, test } from '@playwright/test';
import { visibleTarget } from './fixtures/visible-target';
import { stored } from './fixtures/plan-snapshot';
import { buildRichSnapshot, captureVpState, seedVpPage, VP_FIXED_MS } from './fixtures/visual-parity';

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`R18 ledger · ${colorScheme}`, () => {
    test.use({ colorScheme, viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, timezoneId: 'Asia/Tehran', locale: 'fa-IR' });

    test('captures Today, Calendar, Plan, Review, Analytics and sheets (01–17, 28–29)', async ({ page }) => {
      test.setTimeout(60_000);
      const snap = buildRichSnapshot();
      const rich = await seedVpPage(page, null);
      const capture = (name: string) => captureVpState(page, 'R18', colorScheme, name, rich);
      const button = (name: string) => page.getByRole('button', { name, exact: true });
      const dialog = (name: string) => page.getByRole('dialog', { name, exact: true });
      const mode = (name: string) => page.getByRole('group', { name: 'نمای برنامه' }).getByRole('button', { name, exact: true });

      await expect(page.getByRole('heading', { name: 'برای این روز وظیفه‌ای برنامه‌ریزی نشده' })).toBeVisible();
      await capture('01-empty');
      await seedVpPage(page, snap);
      const hero = page.getByRole('region', { name: 'نمای سریع امروز' });
      await expect(hero).toContainText('۳۰ دقیقه');
      await expect.poll(async () => (await hero.boundingBox())?.height ?? Infinity).toBeLessThanOrEqual(210);
      await expect.poll(async () => {
        const dock = await page.locator('.dock-chrome').boundingBox();
        return await page.locator('[data-today-row]').evaluateAll((rows, dockTop) =>
          rows.filter((row) => row.getBoundingClientRect().bottom <= dockTop).length, dock?.y ?? 0);
      }).toBeGreaterThanOrEqual(2);
      await capture('02-today');
      await page.evaluate(() => window.scrollTo(0, 200));
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
      await capture('03-scroll');
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.locator('.dock-chrome .fab').click();
      const editor = dialog('افزودن وظیفه');
      await expect(editor.getByRole('button', { name: 'ذخیره' })).toBeInViewport();
      await capture('04-editor');
      await editor.getByRole('button', { name: 'بستن', exact: true }).click();

      await page.getByRole('link', { name: 'تقویم', exact: true }).click();
      const calendar = page.getByRole('grid', { name: 'جدول ماه' });
      await expect(calendar).toBeVisible();
      const calDays = calendar.locator('[data-date]');
      await visibleTarget(calDays.first());
      await visibleTarget(calDays.nth(14));
      await visibleTarget(calDays.last());
      await capture('05-calendar');
      await calendar.locator('[data-date="2026-12-24"]').click();
      await expect(page.locator('.day-task-toggle')).toHaveCount(3);
      await capture('06-day');
      await page.getByRole('dialog').getByRole('button', { name: 'بستن', exact: true }).click();

      await page.getByRole('link', { name: 'برنامه‌ریز', exact: true }).click();
      await expect(page.getByRole('button', { name: 'نمای برنامه', exact: true })).toBeVisible();
      await capture('07-list');
      await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
      await dialog('نمای برنامه').getByRole('group', { name: 'نوع نمایش' }).getByRole('button', { name: 'ماه', exact: true }).click();
      const planDays = page.locator('.plan-cal [data-plan-day]');
      await expect(planDays).toHaveCount(30);
      await visibleTarget(planDays.first());
      await visibleTarget(planDays.nth(14));
      await visibleTarget(planDays.last());
      await capture('08-month');
      await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
      await dialog('نمای برنامه').getByRole('button', { name: 'برد', exact: true }).click();
      await expect(page.getByRole('region', { name: 'برای انجام' })).toBeVisible();
      await capture('09-board');
      await page.getByRole('region', { name: 'انجام‌شده' }).scrollIntoViewIfNeeded();
      await capture('28-lanes');
      await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
      await dialog('نمای برنامه').getByRole('button', { name: 'فهرست', exact: true }).click();
      const recovery = page.locator('.triage-line');
      await recovery.click();
      const triage = dialog('برای چه روزی بذاریم؟');
      await expect(triage).toContainText('عقب‌افتاده');
      await expect.poll(async () => {
        const proposal = await triage.locator('.sheet-body li').last().boundingBox();
        const summary = await triage.locator('.sheet-footer').boundingBox();
        return proposal && summary ? summary.y - proposal.y - proposal.height : Infinity;
      }).toBeLessThanOrEqual(48);
      await capture('29-triage');
      await dialog('برای چه روزی بذاریم؟').getByRole('button', { name: 'بعداً' }).click();

      await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
      await dialog('نمای برنامه').getByRole('button', { name: /جعبهٔ مرور|مرور/ }).click();
      await expect(page.getByRole('region', { name: 'کارت‌های مرور' })).toBeVisible();
      await capture('10-review');
      await page.getByRole('button', { name: /شروع مرور/ }).click();
      const review = page.getByRole('region', { name: 'جلسه مرور' });
      await expect(review.getByText('تفاوت میتوز و میوز چیست؟')).toBeVisible();
      await expect(review.locator('.card-face')).toHaveCount(1);
      await capture('11-session');
      await review.getByRole('button', { name: /نمایش پاسخ/ }).click();
      await expect(review.getByText('یادآوری چطور بود؟')).toBeVisible();
      const gradeButtons = review.getByRole('group', { name: 'ارزیابی مرور' }).getByRole('button');
      await expect(gradeButtons).toHaveCount(4);
      const gradeBgs = await gradeButtons.evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor));
      expect(new Set(gradeBgs).size).toBe(1);
      await capture('12-answer');
      await review.getByRole('button', { name: 'بستن جلسه' }).click();

      await page.getByRole('link', { name: 'آمار', exact: true }).click();
      await expect(button('کارت امروز')).toBeVisible();
      await capture('13-analytics');
      await button('کارت امروز').click();
      await expect(dialog('کارت امروز').locator('canvas')).toBeVisible();
      await capture('14-story');
      await dialog('کارت امروز').getByRole('button', { name: 'بستن', exact: true }).click();

      await page.getByRole('link', { name: 'امروز', exact: true }).click();
      await button('تنظیمات').click();
      await expect(dialog('تنظیمات').locator('.group-head')).toHaveCount(7);
      const visibleSettingsHeadings = await dialog('تنظیمات').getByRole('heading', { name: 'تنظیمات', exact: true }).evaluateAll(
        (els) => els.filter((el) => el.getBoundingClientRect().width > 2 && el.getBoundingClientRect().height > 2).length,
      );
      expect(visibleSettingsHeadings).toBe(1);
      await capture('15-settings');
      await dialog('تنظیمات').getByRole('button', { name: 'بستن', exact: true }).click();
      await button('دستیار هوش مصنوعی').click();
      await expect(page.getByRole('dialog').getByText(/بدون کلید/).first()).toBeVisible();
      await capture('16-ai');
      await page.getByRole('dialog').getByRole('button', { name: 'بستن', exact: true }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);

      await button('تمرکز آزاد').click();
      await expect(dialog('شروع تمرکز').getByRole('button', { name: 'شروع', exact: true })).toBeInViewport();
      await expect(dialog('شروع تمرکز').getByText('شروع جلسه تمرکز')).toHaveCount(0);
      await capture('17-launch');
    });

    test('captures Focus lifetime, Back, cancel and early completion (18–22, 24–27)', async ({ page }) => {
      test.setTimeout(60_000);
      const hash = await seedVpPage(page, buildRichSnapshot());
      const capture = (name: string) => captureVpState(page, 'R18', colorScheme, name, hash);
      const launcher = page.getByRole('dialog', { name: 'شروع تمرکز', exact: true });
      const overlay = page.getByRole('dialog', { name: 'تمرکز', exact: true });
      const mini = page.getByRole('region', { name: 'نوار تمرکز فعال' });
      const launch = () => page.getByRole('button', { name: 'تمرکز آزاد', exact: true }).click();
      const start = () => launcher.getByRole('button', { name: 'شروع', exact: true }).click();
      const cancel = () => overlay.getByRole('button', { name: 'لغو', exact: true }).click();
      const exit = () => page.getByRole('button', { name: 'لغو بدون ثبت', exact: true }).click();
      const finish = overlay.getByRole('button', { name: 'پایان و ثبت', exact: true });

      await launch();
      await launcher.getByRole('button', { name: 'باران', exact: true }).click();
      await start();
      await expect(finish).toBeDisabled();
      await capture('18-focus');
      await overlay.getByRole('button', { name: 'کوچک کردن' }).click();
      await expect(mini).toBeVisible();
      const completion19 = page.locator('[data-today-row] .completion').first();
      await visibleTarget(completion19);
      await expect.poll(async () => {
        const row = await page.locator('[data-today-row]').first().boundingBox();
        const bar = await mini.boundingBox();
        return row && bar ? bar.y - row.y - row.height : -Infinity;
      }).toBeGreaterThanOrEqual(8);
      await capture('19-mini');
      await mini.getByRole('button', { name: 'باز کردن تمرکز' }).click();
      await page.clock.setFixedTime(new Date(VP_FIXED_MS + 65_000));
      await expect(finish).toBeEnabled();
      await capture('20-finish');
      await cancel();
      await expect(page.getByRole('dialog', { name: 'تأیید لغو' })).toBeVisible();
      await capture('21-confirm');
      await exit();
      await expect(overlay).toHaveCount(0);
      expect(Object.keys((await stored(page)).studySessions)).toHaveLength(1);
      await capture('22-exit');

      await launch();
      await start();
      await page.goBack();
      await expect(overlay).toHaveCount(0);
      await expect(mini).toBeVisible();
      const completion24 = page.locator('[data-today-row] .completion').first();
      await visibleTarget(completion24);
      await expect.poll(async () => {
        const row = await page.locator('[data-today-row]').first().boundingBox();
        const bar = await mini.boundingBox();
        return row && bar ? bar.y - row.y - row.height : -Infinity;
      }).toBeGreaterThanOrEqual(8);
      await capture('24-back');
      await mini.getByRole('button', { name: 'باز کردن تمرکز' }).click();
      await cancel();
      await exit();
      await launch();
      await launcher.getByRole('button', { name: 'بستن', exact: true }).click();
      await expect(launcher).toHaveCount(0);
      await capture('25-dismiss');

      await launch();
      await launcher.getByRole('button', { name: 'تمرکز تکی', exact: true }).click();
      await start();
      await page.clock.setFixedTime(new Date(VP_FIXED_MS + 130_000));
      await finish.click();
      const confirmation = page.getByRole('dialog', { name: 'تأیید پایان' });
      await expect(confirmation).toBeVisible();
      await capture('26-early');
      await confirmation.getByRole('button', { name: 'ثبت و پایان' }).click();
      await expect(page.getByRole('dialog', { name: 'جلسه تمرکز تمام شد' })).toBeVisible();
      expect(Object.keys((await stored(page)).studySessions)).toHaveLength(2);
      await capture('27-complete');
    });
  });
}
