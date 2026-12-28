import { describe, expect, it } from 'vitest';

import { bidiIsolate } from '../../src/lib/domain/text/bidi';
import { toPersianDigits } from '../../src/lib/domain/text/digits';
import { formatDuration } from '../../src/lib/domain/text/duration';

describe('Persian text helpers', () => {
  it('converts only ASCII digits in a string or number', () => {
    expect(toPersianDigits('2026')).toBe('۲۰۲۶');
    expect(toPersianDigits(-20)).toBe('-۲۰');
    expect(toPersianDigits('فلش‌کارت 0123456789 ١٢٣ ۱۲۳'))
      .toBe('فلش‌کارت ۰۱۲۳۴۵۶۷۸۹ ١٢٣ ۱۲۳');
  });

  it.each([
    [-1, '۰ دقیقه'], [0, '۰ دقیقه'], [45, '۴۵ دقیقه'], [47, '۴۷ دقیقه'],
    [60, '۱ ساعت'], [80, '۱ ساعت و ۲۰ دقیقه'], [90, '۱ ساعت و ۳۰ دقیقه'],
    [120, '۲ ساعت'], [447, '۷ ساعت و ۲۷ دقیقه'],
  ] as const)('formats %s minutes as %s', (minutes, text) => {
    expect(formatDuration(minutes)).toBe(text);
  });

  it.each([
    ['مرور فصل Neurology - Stroke (D12)', 'مرور فصل \u2066Neurology - Stroke (D12)\u2069'],
    ['برنامه مطالعه امروز', 'برنامه مطالعه امروز'],
    ['فلش‌کارت', 'فلش‌کارت'],
    ['Imaging & Coma', '\u2066Imaging & Coma\u2069'],
    ['دستیار مستقیم \u2066(BYOK)\u2069', 'دستیار مستقیم \u2066(BYOK)\u2069'],
    ['Gemini یا \u2066(BYOK)\u2069', '\u2066Gemini\u2069 یا \u2066(BYOK)\u2069'],
    ['شیمی 2', 'شیمی \u20662\u2069'],
    ['فلش‌کارت 12:30 و ۱۲:۳۰', 'فلش‌کارت \u206612:30\u2069 و ۱۲:۳۰'],
  ] as const)('isolates directional runs in %s and stays idempotent', (input, expected) => {
    expect(bidiIsolate(input)).toBe(expected);
    expect(bidiIsolate(expected)).toBe(expected);
  });
});
