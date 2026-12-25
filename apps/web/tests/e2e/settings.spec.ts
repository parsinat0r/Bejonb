import { expect, test } from '@playwright/test';
import { emptyBackup } from '../../src/lib/domain/model';
import { seed, stored, today } from './fixtures/plan-snapshot';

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

test('connects planner defaults, FAB side, daily focus goal, and review box gating (W3)', async ({ page }) => {
  const snapshot = emptyBackup(1);
  snapshot.studySessions['s1'] = {
    id: 's1', taskId: null, subject: 'عمومی', localDate: today, durationMinutes: 35,
    startedAt: 1, endedAt: 2, updatedAt: 1, deletedAt: null, itemId: null,
  };
  await seed(page, snapshot, '/today');

  await page.getByRole('button', { name: 'تنظیمات' }).click();
  const dialog = page.getByRole('dialog', { name: 'تنظیمات' });

  // Section 1: planner toggles
  await dialog.getByRole('button', { name: /امروز و برنامه‌ریزی/ }).click();
  await dialog.getByRole('switch', { name: /فقط وظایف ضروری/ }).click();
  await dialog.getByRole('radio', { name: 'چپ' }).click();
  await dialog.getByRole('switch', { name: /جعبه مرور/ }).click();

  // Section 2: focus goal (Persian digits)
  await dialog.getByRole('button', { name: /تمرکز و صدا/ }).click();
  await dialog.getByLabel('هدف تمرکز روزانه').fill('۶۰');
  await dialog.getByRole('button', { name: 'ذخیره هدف' }).click();

  await dialog.getByRole('button', { name: 'بستن' }).click();
  await expect(page.getByText('تمرکز امروز · ۳۵ از ۶۰ دقیقه')).toBeVisible();

  const db = await stored(page);
  expect(db.preferences).toMatchObject({
    floorShieldDefault: true,
    fabOnRight: false,
    reviewBoxEnabled: true,
    dailyFocusGoalMinutes: 60,
  });
});

test('shares occasion category filters between Settings and Calendar (W4)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');

  await page.getByRole('button', { name: 'تنظیمات' }).click();
  const dialog = page.getByRole('dialog', { name: 'تنظیمات' });
  await dialog.getByRole('button', { name: /تقویم و مناسبت‌ها/ }).click();
  const religious = dialog.getByRole('checkbox', { name: 'مذهبی' });
  await expect(religious).toBeChecked();
  await religious.click();
  await expect(religious).not.toBeChecked();
  await dialog.getByRole('button', { name: 'بستن' }).click();

  await page.getByRole('link', { name: 'تقویم' }).click();
  await expect(page.getByRole('button', { name: 'مذهبی' })).toHaveAttribute('aria-pressed', 'false');

  const db = await stored(page);
  expect(db.preferences?.enabledOccasionCategories).not.toContain('RELIGIOUS');
});

test('persists ambient noise, sound effects toggle, finish bell style, and notification status (W5)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');

  await page.getByRole('button', { name: 'تنظیمات' }).click();
  const dialog = page.getByRole('dialog', { name: 'تنظیمات' });

  await dialog.getByRole('button', { name: /تمرکز و صدا/ }).click();
  await dialog.getByRole('radio', { name: 'باران' }).click();
  await dialog.getByRole('radio', { name: 'زنگ کلاسیک' }).click();

  const effects = dialog.getByRole('switch', { name: /جلوه‌های صوتی/ });
  await expect(effects).toBeChecked();
  await effects.click();
  await expect(dialog.getByRole('radio', { name: 'زنگ کلاسیک' })).toHaveCount(0);

  await dialog.getByRole('button', { name: /یادآوری و اعلان‌ها/ }).click();
  await expect(dialog).toContainText('اعلان‌ها');

  const db = await stored(page);
  expect(db.preferences).toMatchObject({
    ambientNoiseMode: 'rain',
    soundEffectsEnabled: false,
    finishBellStyle: 'bell',
  });
});

test('shows read-only update status when no worker is waiting (W6)', async ({ page }) => {
  await seed(page, emptyBackup(1), '/today');

  await page.getByRole('button', { name: 'تنظیمات' }).click();
  const dialog = page.getByRole('dialog', { name: 'تنظیمات' });
  await dialog.getByRole('button', { name: /راهنما و درباره بجنب/ }).click();
  await expect(dialog).toContainText('به‌روزرسانی آماده‌ای نیست');
});

test('verifies 7-section order, no native-only controls, no provider calls, 48px targets, and responsive light/dark captures (W7)', async ({ page }) => {
  const externalRequests: string[] = [];
  page.on('request', (req) => {
    const url = req.url();
    if (!url.startsWith('http://127.0.0.1:') && !url.startsWith('data:') && !url.startsWith('blob:')) {
      externalRequests.push(url);
    }
  });

  await seed(page, emptyBackup(1), '/today');
  const settingsBtn = page.getByRole('button', { name: 'تنظیمات' });
  await settingsBtn.click();
  const dialog = page.getByRole('dialog', { name: 'تنظیمات' });
  await expect(dialog).toBeVisible();

  // Exact 7 sections in order
  const headings = await dialog.locator('section.group > button.group-head .title').allTextContents();
  expect(headings).toEqual([
    'امروز و برنامه‌ریزی',
    'تمرکز و صدا',
    'یادآوری و اعلان‌ها',
    'تقویم و مناسبت‌ها',
    'ظاهر و حرکت',
    'داده‌ها و حریم خصوصی',
    'راهنما و درباره بجنب',
  ]);

  // No platform-only Android controls and no external calls on open
  const bodyText = await dialog.textContent();
  expect(bodyText).not.toMatch(/رنگ پویا|ساعت یادآور|Material You/);
  expect(externalRequests).toEqual([]);

  // All 7 section triggers meet 48px minimum height
  const triggerHeights = await dialog.locator('section.group > button.group-head').evaluateAll(
    (els) => els.map((el) => el.getBoundingClientRect().height),
  );
  for (const h of triggerHeights) expect(h).toBeGreaterThanOrEqual(48);

  // Capture 390x844 light & dark schemes
  await dialog.getByRole('button', { name: /ظاهر و حرکت/ }).click();
  await page.screenshot({ path: 'test-results/settings-390x844-light.png' });
  await dialog.getByRole('radio', { name: 'تیره' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.screenshot({ path: 'test-results/settings-390x844-dark.png' });

  // No horizontal overflow across 320, 390, 430 px (including 200% text at 390 px)
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await dialog.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    expect(overflow, `overflow at ${width}px`).toBe(false);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const overflow200 = await dialog.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  expect(overflow200, 'overflow at 200% text').toBe(false);
  await page.evaluate(() => { document.documentElement.style.fontSize = ''; });

  // Escape closes and returns focus
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(settingsBtn).toBeFocused();
});
