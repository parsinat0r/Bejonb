import { expect, test } from '@playwright/test';

test('renders the Persian wordmark, walking-step art and RTL shell in Safari/WebKit', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'بجنب' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'نقش گام‌های حرکت' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'امروز' })).toBeVisible();
  await expect(page.locator('.brand-mark')).toBeVisible();
  await expect(page.locator('main.app-shell')).toHaveAttribute('dir', 'rtl');
  await expect
    .poll(() => page.evaluate(() => document.fonts.check('400 16px Estedad')))
    .toBe(true);
});
