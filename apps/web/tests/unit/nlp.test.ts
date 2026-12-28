import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import fixtures from '../fixtures/android/nlp-cases.json';

import { parseTask } from '../../src/lib/domain/text/nlp';

describe('Android Persian task parser parity', () => {
  it('maps all 28 parse calls across the 15 pinned Android tests', () => {
    const source = readFileSync(
      new URL('../fixtures/android/source/PersianTaskNlpParserTest.kt', import.meta.url),
      'utf8',
    );
    let method = '';
    const calls = source.split('\n').flatMap((line, index) => {
      method = /fun `([^`]+)`/.exec(line)?.[1] ?? method;
      const call = /PersianTaskNlpParser\.parse\("([^"]+)", today\)/.exec(line);
      return call ? [{ method, line: index + 1, input: call[1], today: '2026-12-15' }] : [];
    });
    expect(source.match(/@Test\b/g)).toHaveLength(15);
    expect(new Set(calls.map((call) => call.method)).size).toBe(15);
    expect(calls).toHaveLength(28);
    expect(fixtures.cases.map(({ method, line, input, today }) => ({ method, line, input, today })))
      .toEqual(calls);
  });

  it.each(fixtures.cases)('matches line $line ($method)', ({ input, today, expected }) => {
    expect(parseTask(input, today)).toEqual(expected);
  });

  for (const { family, name, input, today, expected } of fixtures.regressions) {
    it(`${family}: ${name}`, () => {
      expect(parseTask(input, today)).toEqual(expected);
    });
  }

  it('returns fresh recurrence records and arrays on every parse', () => {
    const input = 'باشگاه هر یکشنبه و سه شنبه';
    const first = parseTask(input, '2026-12-15');
    const second = parseTask(input, '2026-12-15');
    expect(first.recurrence).toBeTruthy();
    expect(second.recurrence).toEqual(first.recurrence);
    expect(second.recurrence).not.toBe(first.recurrence);
    expect(second.recurrence?.daysOfWeek).not.toBe(first.recurrence?.daysOfWeek);
    expect(second.recurrence?.skippedDates).not.toBe(first.recurrence?.skippedDates);
  });
});
