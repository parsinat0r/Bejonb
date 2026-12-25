import { expect, test, type Page } from '@playwright/test';

const fixture = 'http://127.0.0.1:4174/tests/e2e/fixtures/sheet-gestures.html';

async function openSheet(page: Page) {
  const trigger = page.getByRole('button', { name: 'باز کردن برگه' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'ویرایش وظیفه' });
  await expect(dialog).toBeVisible();
  return { dialog, trigger };
}

async function drag(page: Page, x: number, y: number, dx: number, dy: number) {
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 8 });
  await page.mouse.up();
}

test.beforeEach(async ({ page }) => {
  await page.goto(fixture);
});

test('reveals a trailing RTL action tray and closes it with real pointer drags', async ({ page }) => {
  const row = page.getByRole('button', { name: 'وظیفهٔ آزمایشی' });
  await expect(row).toBeVisible();
  await row.click();
  await expect(page.locator('[data-clicks]')).toHaveText('1');
  const box = (await row.boundingBox())!;
  await drag(page, box.x + 120, box.y + 24, 72, 0);
  await expect(page.locator('[data-opens]')).toHaveText('1');
  const action = page.getByRole('button', { name: 'انتقال' });
  await expect(action).toBeVisible();
  await expect(page.locator('.swipe-actions')).toHaveCSS('inline-size', '88px');
  await expect.poll(() => page.locator('.swipe-foreground').evaluate(
    (element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m41,
  )).toBe(88);

  const shifted = (await row.boundingBox())!;
  await drag(page, shifted.x + 100, shifted.y + 24, -77, 0);
  await expect(page.locator('[data-closes]')).toHaveText('1');
  await expect(action).toHaveCount(0);
  await expect(page.locator('[data-clicks]')).toHaveText('1');
});

test('cancels the long press on movement or pointercancel and fires once while stationary', async ({ page }) => {
  const row = page.getByRole('button', { name: 'وظیفهٔ آزمایشی' });
  await expect(row).toBeVisible();
  const box = (await row.boundingBox())!;
  const x = box.x + 120;
  const y = box.y + 24;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 30);
  await page.waitForTimeout(500);
  await expect(page.locator('[data-holds]')).toHaveText('0');
  await page.mouse.up();
  await expect(page.locator('[data-opens]')).toHaveText('0');

  await row.evaluate((el) => el.addEventListener('pointerdown', (event) => {
    el.dataset.pointer = String(event.pointerId);
  }, { once: true }));
  await page.mouse.move(x, y);
  await page.mouse.down();
  const pointerId = Number(await row.getAttribute('data-pointer'));
  await row.dispatchEvent('pointercancel', { pointerId, pointerType: 'mouse', bubbles: true });
  await page.waitForTimeout(500);
  await expect(page.locator('[data-holds]')).toHaveText('0');
  await page.mouse.up();

  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect(page.locator('[data-holds]')).toHaveText('1');
  await page.waitForTimeout(475);
  await expect(page.locator('[data-holds]')).toHaveText('1');
  await page.mouse.up();
});

test('exposes an accessible action toggle and leaves vertical panning enabled', async ({ page }) => {
  const toggle = page.getByRole('button', { name: 'کنش‌های ردیف' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('button', { name: 'انتقال' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const row = page.locator('.swipe-foreground');
  await expect(row).toHaveCSS('touch-action', 'pan-y');
});

test('traps focus, makes the background inert and restores the trigger on Escape', async ({ page }) => {
  const { dialog, trigger } = await openSheet(page);
  const close = dialog.getByRole('button', { name: 'بستن' });
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(close).toBeFocused();
  expect(await dialog.ariaSnapshot()).toContain('dialog "ویرایش وظیفه"');
  await trigger.evaluate((element) => (element as HTMLElement).focus());
  await expect(close).toBeFocused();
  const handle = dialog.getByRole('button', { name: 'تغییر ارتفاع برگه' });
  await page.keyboard.press('Shift+Tab');
  await expect(handle).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'ذخیره' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(handle).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page.locator('[data-dismissals]')).toHaveText('1');
});

test('browser Back dismisses the modal without leaving the fixture document', async ({ page }) => {
  const original = await page.evaluate(() => {
    window.addEventListener('popstate', () => { document.body.dataset.shellBack = 'yes'; });
    return performance.timeOrigin;
  });
  const { dialog, trigger } = await openSheet(page);
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(page).toHaveURL(fixture);
  expect(await page.locator('body').getAttribute('data-shell-back')).toBeNull();
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(original);
});

test('snaps to half height and then dismisses from the handle without leaving inline motion styles', async ({ page }) => {
  const { dialog } = await openSheet(page);
  const panel = dialog.locator('.sheet-panel');
  await expect.poll(() => panel.evaluate((element) => element.getAnimations().length)).toBe(0);
  const handle = dialog.getByRole('button', { name: 'تغییر ارتفاع برگه' });
  await expect(handle).toHaveCSS('touch-action', 'none');
  await expect(dialog.locator('.sheet-body')).toHaveCSS('touch-action', 'pan-y');
  await expect.poll(() => panel.evaluate((element) => element.getAnimations().length)).toBe(0);
  const box = (await handle.boundingBox())!;
  const height = (await panel.boundingBox())!.height;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + height * 0.31, { steps: 10 });
  await page.waitForTimeout(120);
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(() => panel.evaluate((element) => element.getAnimations().length)).toBe(0);
  expect(await panel.evaluate((element) => element.style.transform)).toBe('');
  const half = (await handle.boundingBox())!;
  expect(half.y - box.y).toBeGreaterThan(height * 0.4);
  await drag(page, half.x + half.width / 2, half.y + half.height / 2, 0, height * 0.38);
  await expect(dialog).toHaveCount(0);
  expect(await page.locator('.sheet-panel').evaluate((element) => element.style.transform)).toBe('');
  await expect(page.locator('[data-dismissals]')).toHaveText('1');
});

test('uses opacity-only motion with reduced motion and respects the keyboard inset', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    const calls: string[][] = [];
    Object.assign(window, { sheetMotionProperties: calls });
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.matches('.sheet-panel, .sheet-scrim') && Array.isArray(frames)) {
        calls.push([...new Set(frames.flatMap((frame) => Object.keys(frame)))]);
      }
      return animate.call(this, frames, options);
    };
    document.documentElement.style.setProperty('--keyboard-inset', '120px');
  });
  const { dialog } = await openSheet(page);
  const panel = dialog.locator('.sheet-panel');
  const bottom = await panel.evaluate((element) => element.getBoundingClientRect().bottom);
  expect(bottom).toBeLessThanOrEqual(await page.evaluate(() => window.innerHeight - 119));
  await dialog.getByRole('button', { name: 'بستن' }).click();
  await expect(dialog).toHaveCount(0);
  const calls = await page.evaluate(() => (window as Window & { sheetMotionProperties: string[][] }).sheetMotionProperties);
  expect(calls.length).toBeGreaterThan(0);
  expect(calls.flat().every((key) => key === 'opacity')).toBe(true);
});
