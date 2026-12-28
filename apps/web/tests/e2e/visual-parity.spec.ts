import { expect, test } from '@playwright/test';
import {
  buildRichSnapshot,
  captureVpState,
  resolveVpBase,
  sampleNativePagerSwipe,
  seedVpPage,
  writeArtifact,
  type VpScheme,
} from './fixtures/visual-parity';

const schemes: VpScheme[] = ['light', 'dark'];

for (const scheme of schemes) {
  test(`VP01 ${scheme}`, async ({ browser }) => {
    const base = resolveVpBase();
    const originDir = `${base.replace(/[^a-z0-9]+/gi, '_')}/VP01/${scheme}`;

    // Empty fresh profile
    const emptyCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const emptyPage = await emptyCtx.newPage();
    try {
      const entryHash = await seedVpPage(emptyPage, null, '/today');
      await expect(emptyPage.locator('html')).toHaveAttribute('data-theme', scheme);
      await expect(emptyPage.locator('html')).toHaveAttribute('data-accent', 'bejonb');
      await expect(
        emptyPage.getByRole('heading', { name: 'برای این روز وظیفه‌ای برنامه‌ریزی نشده' }),
      ).toBeVisible();
      const emptyMeta = await captureVpState(emptyPage, 'VP01', scheme, 'L1-empty', entryHash);
      expect(emptyMeta.oledBlack).toBe(false);
      expect(emptyMeta.calmMotion).toBe(false);
      expect(emptyMeta.entryHash).toMatch(/^\/assets\/index-[A-Za-z0-9_-]+\.js$/);
      expect(emptyMeta.viewport).toEqual({ width: 390, height: 844 });
    } finally {
      await emptyCtx.close();
    }

    // Populated 30/90 profile + L2 swipe trace
    const richCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const richPage = await richCtx.newPage();
    try {
      const entryHash = await seedVpPage(richPage, buildRichSnapshot(), '/today');
      await expect(richPage.locator('html')).toHaveAttribute('data-theme', scheme);
      await expect(richPage.locator('html')).toHaveAttribute('data-accent', 'bejonb');
      const hero = richPage.getByRole('region', { name: 'نمای سریع امروز' });
      await expect(hero.getByText('۳۰ دقیقه انجام‌شده', { exact: true })).toBeVisible();
      await expect(hero.getByText('از ۹۰ دقیقه برنامه')).toBeVisible();
      const agenda = richPage.getByRole('region', { name: 'وظایف' });
      await expect(agenda.getByText('مرور فصل اول')).toBeVisible();
      await expect(agenda.getByText('خلاصه‌نویسی نکات')).toBeVisible();
      await expect(agenda.getByText('تست‌زنی زمان‌دار')).toBeAttached();

      await captureVpState(richPage, 'VP01', scheme, 'L1-rich', entryHash);
      const swipeTrace = await sampleNativePagerSwipe(richPage);
      writeArtifact(`${originDir}/L2-swipe-trace.json`, JSON.stringify(swipeTrace, null, 2));
      await captureVpState(richPage, 'VP01', scheme, 'L2-after-swipe', entryHash);
    } finally {
      await richCtx.close();
    }
  });

  test(`VP02 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/today');
      const iconCheck = await page.evaluate(() => {
        const spriteSymbols = document.querySelectorAll('svg.icon-sprite symbol').length;
        const settingsUse = document
          .querySelector('button[aria-label="تنظیمات"] svg.icon use')
          ?.getAttribute('href');
        const settingsSvg = document.querySelector('button[aria-label="تنظیمات"] svg.icon');
        const dockUses = Array.from(document.querySelectorAll('.dock-chrome nav svg.icon use')).map(
          (u) => u.getAttribute('href'),
        );
        return {
          spriteSymbols,
          settingsUse,
          fill: settingsSvg?.getAttribute('fill'),
          stroke: settingsSvg?.getAttribute('stroke'),
          dockUses,
        };
      });
      expect(iconCheck.spriteSymbols).toBe(79);
      expect(iconCheck.settingsUse).toBe('#i-Settings');
      expect(iconCheck.fill).toBe('currentColor');
      expect(iconCheck.stroke).toBe('none');
      expect(iconCheck.dockUses).toEqual([
        '#i-Today',
        '#i-CalendarMonth',
        '#i-ViewAgenda',
        '#i-Analytics',
      ]);
      await captureVpState(page, 'VP02', scheme, 'L1-icons', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP03 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/today');
      await page.waitForTimeout(450);
      const trace = await sampleNativePagerSwipe(page);
      expect(trace.historyPushes).toHaveLength(1);
      expect(trace.historyPushes[0]?.url).toBe('/calendar');
      expect(Math.abs(trace.scrollLeft + trace.clientWidth)).toBeLessThanOrEqual(2);
      await expect(page).toHaveURL(/\/calendar$/);
      await expect(page.getByRole('link', { name: 'تقویم' })).toHaveAttribute('aria-current', 'page');
      await captureVpState(page, 'VP03', scheme, 'L2-calendar-settled', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP04 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/today');
      const tokens = await page.evaluate(() => {
        const cs = getComputedStyle(document.documentElement);
        return {
          heroRadius: cs.getPropertyValue('--radius-hero').trim(),
          cardRadius: cs.getPropertyValue('--radius-card').trim(),
          controlRadius: cs.getPropertyValue('--radius-control').trim(),
          chipRadius: cs.getPropertyValue('--radius-chip').trim(),
          joinGap: cs.getPropertyValue('--join-gap').trim(),
          headlineL: cs.getPropertyValue('--type-headline-l').trim(),
          bg: cs.getPropertyValue('--md-background').trim().toLowerCase(),
        };
      });
      expect(tokens.heroRadius).toBe('28px');
      expect(tokens.cardRadius).toBe('24px');
      expect(tokens.controlRadius).toBe('18px');
      expect(tokens.chipRadius).toBe('14px');
      expect(tokens.joinGap).toBe('2px');
      expect(tokens.headlineL).toContain('1.75rem');
      expect(tokens.bg).toBe(scheme === 'dark' ? '#0f121a' : '#fbf8f7');
      await captureVpState(page, 'VP04', scheme, 'L1-tokens', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP05 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/today');
      const dockInfo = await page.evaluate(() => {
        const nav = document.querySelector('.dock-chrome nav')!;
        const fab = document.querySelector('.dock-chrome .fab')!;
        const activeLink = nav.querySelector('a[aria-current="page"]')!;
        const inactiveSpans = Array.from(nav.querySelectorAll('a:not([aria-current="page"]) span')).map(
          (el) => el.classList.contains('sr-only'),
        );
        const navBox = nav.getBoundingClientRect();
        const fabBox = fab.getBoundingClientRect();
        return {
          navHeight: Math.round(navBox.height),
          fabSize: Math.round(fabBox.width),
          backdrop: getComputedStyle(nav).backdropFilter,
          activeBg: getComputedStyle(activeLink).backgroundColor,
          allInactiveHidden: inactiveSpans.every(Boolean),
          fabOnRight: fabBox.left > navBox.left,
        };
      });
      expect(dockInfo.navHeight).toBe(64);
      expect(dockInfo.fabSize).toBe(58);
      expect(dockInfo.backdrop).toBe('none');
      expect(dockInfo.allInactiveHidden).toBe(true);
      expect(dockInfo.fabOnRight).toBe(true);
      await captureVpState(page, 'VP05', scheme, 'L1-header-dock', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP06 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/today');
      await page.getByRole('button', { name: 'تنظیمات' }).click();
      const dialog = page.getByRole('dialog', { name: 'تنظیمات' });
      await expect(dialog).toBeVisible();
      await expect(dialog.locator('.hero-emblem')).toBeVisible();
      const headerIcons = await dialog.locator('.group-head .badge svg.icon use').count();
      expect(headerIcons).toBe(7);
      await captureVpState(page, 'VP06', scheme, 'L3-settings-closed', entryHash);
      await dialog.getByRole('button', { name: /ظاهر و حرکت/ }).click();
      await expect(dialog.getByText('حالت نمایش')).toBeVisible();
      await captureVpState(page, 'VP06', scheme, 'L3-settings-appearance', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP07 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, null, '/today');
      await expect(page.locator('.week-month')).toHaveCSS('border-top-width', '0px');
      await expect(page.locator('.today-empty .empty-badge')).toBeVisible();
      await captureVpState(page, 'VP07', scheme, 'L1-empty-ambient', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP08 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/today');
      await expect(page.locator('.hero .wavy-track')).toBeVisible();
      await expect(page.locator('.hero .progress-badge')).toBeVisible();
      await expect(page.locator('.next-card .play-btn')).toBeVisible();
      await expect(page.locator('.next-card .next-meta')).toContainText('زیست');
      await captureVpState(page, 'VP08', scheme, 'L1-rich-hero', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP09 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/today');
      const rails = await page.locator('.tab-panel[data-active="true"] [data-today-row] .rail').count();
      expect(rails).toBeGreaterThanOrEqual(2);
      await page.locator('.tab-panel[data-active="true"] [data-today-row]').first().scrollIntoViewIfNeeded();
      await captureVpState(page, 'VP09', scheme, 'L1-joined-rows', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP10 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/today');
      await page.locator('.dock-chrome .fab').click();
      const dialog = page.getByRole('dialog', { name: 'افزودن وظیفه' });
      await expect(dialog).toBeVisible();
      const scrimBg = await dialog.locator('.sheet-scrim').evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(scrimBg).toBe('rgba(0, 0, 0, 0.32)');
      await captureVpState(page, 'VP10', scheme, 'L4-sheet-scrim', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP11 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/today');
      await page.locator('.dock-chrome .fab').click();
      const dialog = page.getByRole('dialog', { name: 'افزودن وظیفه' });
      await expect(dialog.locator('.title-input')).toBeVisible();
      await expect(dialog.locator('.field-chip svg.icon use').first()).toBeVisible();
      await expect(dialog.locator('.group-pill')).toBeVisible();
      await captureVpState(page, 'VP11', scheme, 'L4-editor-polished', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP12 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/calendar');
      await expect(page.locator('.cal-grid .cal-corners').first()).toBeVisible();
      await expect(page.locator('.today-anchor')).toBeVisible();
      await captureVpState(page, 'VP12', scheme, 'L5-calendar-grid', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP13 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/calendar');
      await page.locator('[role="gridcell"][data-date="2026-12-24"]').click();
      await expect(page.locator('.day-task-toggle svg.icon use').first()).toBeVisible();
      await captureVpState(page, 'VP13', scheme, 'L5-day-sheet', entryHash);
    } finally {
      await ctx.close();
    }
  });

  test(`VP14-VP17 ${scheme}`, async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      colorScheme: scheme,
      timezoneId: 'Asia/Tehran',
      locale: 'fa-IR',
    });
    const page = await ctx.newPage();
    try {
      const entryHash = await seedVpPage(page, buildRichSnapshot(), '/plan');
      await expect(page.locator('.triage-line')).toBeVisible();
      await expect(page.locator('.cap-meter').first()).toBeVisible();
      await captureVpState(page, 'VP14-VP15', scheme, 'L6-plan-list', entryHash);
      await page.getByRole('button', { name: 'نمای برنامه', exact: true }).click();
      await page.getByRole('dialog', { name: 'نمای برنامه' }).getByRole('group', { name: 'نوع نمایش' }).getByRole('button', { name: 'برد' }).click();
      await expect(page.locator('.lane').first()).toBeVisible();
      await captureVpState(page, 'VP16', scheme, 'L6-plan-board', entryHash);
    } finally {
      await ctx.close();
    }
  });
}
