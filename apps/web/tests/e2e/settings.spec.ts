import { expect, test } from '@playwright/test';
import { emptyBackup } from '../../src/lib/domain/model';
import { seed, stored } from './fixtures/plan-snapshot';

test.use({ timezoneId: 'Asia/Tehran', viewport: { width: 390, height: 844 } });

test('opens categorized settings, changes theme/accent/OLED/calm motion, persists across reload, and restores focus on close (W2)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');

  const settingsBtn = page.getByRole('button', { name: 'تنظیمات' });
  await settingsBtn.click();

  const dialog = page.getByRole('dialog', { name: 'تنظیمات' });
  await expect(dialog).toBeVisible();

  // Open appearance section
  await dialog.getByRole('button', { name: /ظاهر و حرکت/ }).click();

  // Switch to dark mode -> OLED switch becomes visible
  await dialog.getByRole('radio', { name: 'تیره' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

  const oled = dialog.getByRole('switch', { name: /مشکی خالص/ });
  await expect(oled).toBeVisible();
  await oled.click();
  await expect(oled).toBeChecked();

  // Choose ocean accent preset
  await dialog.getByRole('radio', { name: 'اقیانوس' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'ocean');

  // Enable calm motion
  const calm = dialog.getByRole('switch', { name: /کاهش حرکت/ });
  await calm.click();
  await expect(page.locator('html')).toHaveAttribute('data-calm-motion', 'true');

  // Close and verify focus return
  await dialog.getByRole('button', { name: 'بستن' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(settingsBtn).toBeFocused();

  // Verify persistence in IndexedDB and across reload
  const db = await stored(page);
  expect(db.preferences).toMatchObject({
    darkMode: 'dark',
    oledBlack: true,
    accentPreset: 'ocean',
    calmMotion: true,
  });

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'ocean');
  await expect(page.locator('html')).toHaveAttribute('data-calm-motion', 'true');
});
