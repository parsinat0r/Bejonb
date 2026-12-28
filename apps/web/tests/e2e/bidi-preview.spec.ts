import { expect, test } from '@playwright/test';

test('lays out an isolated Latin task-title fragment left to right in the Persian shell', async ({ page }, testInfo) => {
  await page.goto('/today');
  await page.locator('.dock-chrome').getByRole('button', { name: 'افزودن وظیفه' }).click();
  const editor = page.getByRole('dialog', { name: 'افزودن وظیفه' });
  await editor.getByRole('textbox', { name: 'عنوان وظیفه' }).fill('مرور Neurology (D12)');
  await editor.getByRole('button', { name: 'ذخیره' }).click();
  const preview = page.locator('.tab-panel[data-active="true"] [data-today-row] .task-title');
  await expect(preview).toContainText('مرور');
  await page.evaluate(() => document.fonts.ready);

  const order = await preview.evaluate((element) => {
    const text = element.firstChild!;
    const content = text.textContent!;
    const x = (index: number) => {
      const range = document.createRange();
      range.setStart(text, index);
      range.setEnd(text, index + 1);
      return range.getBoundingClientRect().left;
    };
    return {
      direction: getComputedStyle(element).direction,
      persianStart: x(0),
      latinStart: x(content.indexOf('Neurology')),
      latinEnd: x(content.indexOf(')')),
    };
  });

  expect(order.direction).toBe('rtl');
  expect(order.latinStart).toBeLessThan(order.latinEnd);
  expect(order.latinEnd).toBeLessThan(order.persianStart);
  await page.screenshot({ path: testInfo.outputPath('mixed-title-rtl.png') });
});
