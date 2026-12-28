import { expect, test } from '@playwright/test';
import { emptyBackup } from '../../src/lib/domain/model';
import { seed } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 320, height: 568 } });

test('keeps expanded settings group head in view and fits content width at 320px (C02)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');
  await page.getByRole('button', { name: 'تنظیمات' }).click();
  const settings = page.getByRole('dialog', { name: 'تنظیمات' });
  const body = settings.locator('.settings-body');
  const heads = settings.locator('.group-head');
  await expect(heads).toHaveCount(7);

  // Reproduce Focus -> Reminders width & scrollport jump at 320x568.
  await heads.nth(1).click();
  await expect(heads.nth(1)).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(async () => {
    const headRect = await heads.nth(1).boundingBox();
    const contentW = await body.evaluate((el) => {
      const s = getComputedStyle(el);
      return el.clientWidth - parseFloat(s.paddingInlineStart) - parseFloat(s.paddingInlineEnd);
    });
    return (headRect?.width ?? Infinity) - contentW;
  }).toBeLessThanOrEqual(1);

  await heads.nth(1).evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await heads.nth(2).click();
  await expect(heads.nth(2)).toHaveAttribute('aria-expanded', 'true');
  await expect(heads.nth(2)).toBeInViewport({ ratio: 1 });
  await expect(settings.locator('.group-panel')).toHaveCount(1);

  // Every directed pair (i -> j, i !== j) and every collapse keeps active head top >= scrollport top.
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 7; j++) {
      if (i === j) continue;
      if ((await heads.nth(i).getAttribute('aria-expanded')) !== 'true') {
        await heads.nth(i).click();
      }
      await heads.nth(j).click();
      await expect(heads.nth(j)).toHaveAttribute('aria-expanded', 'true');
      await expect(settings.locator('.group-panel')).toHaveCount(1);
      const ok = await page.evaluate((idx) => {
        const dialog = document.querySelector('.shell-overlay')!;
        const head = dialog.querySelectorAll('.group-head')[idx]!;
        const bodyEl = dialog.querySelector('.settings-body')!;
        const cs = getComputedStyle(bodyEl);
        const contentW = bodyEl.clientWidth - parseFloat(cs.paddingInlineStart) - parseFloat(cs.paddingInlineEnd);
        const dTop = dialog.getBoundingClientRect().top;
        const hRect = head.getBoundingClientRect();
        return { topDelta: hRect.top - dTop, widthDelta: hRect.width - contentW };
      }, j);
      expect(ok.topDelta, `pair ${i}->${j} head top`).toBeGreaterThanOrEqual(-1);
      expect(ok.widthDelta, `pair ${i}->${j} head width`).toBeLessThanOrEqual(1);
    }
    // Collapse check
    if ((await heads.nth(i).getAttribute('aria-expanded')) !== 'true') {
      await heads.nth(i).click();
    }
    await heads.nth(i).click();
    await expect(heads.nth(i)).toHaveAttribute('aria-expanded', 'false');
    await expect(settings.locator('.group-panel')).toHaveCount(0);
  }
});
