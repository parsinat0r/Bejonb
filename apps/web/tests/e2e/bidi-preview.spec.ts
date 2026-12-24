import { expect, test } from '@playwright/test';
import { bidiIsolate } from '../../src/lib/domain/text/bidi';

test('lays out an isolated Latin task-title fragment left to right in the Persian shell', async ({ page }, testInfo) => {
  await page.goto('/today');
  const title = page.getByText('هر روز یک قدم تازه');
  const mixed = bidiIsolate('مرور فصل Neurology - Stroke (D12)');
  await title.evaluate((element, text) => { element.textContent = text; }, mixed);

  const preview = page.locator('.todo-preview');
  await expect(preview).toContainText(mixed);
  await page.evaluate(() => document.fonts.ready);

  const order = await preview.locator('span').evaluate((element) => {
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
