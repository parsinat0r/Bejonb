import { describe, expect, it } from 'vitest';
import { shouldSuppressTouchChrome } from '../../src/lib/ui/touch-chrome';

function el(tag: string, attrs: Record<string, string> = {}) {
  return {
    tagName: tag.toUpperCase(),
    getAttribute: (name: string) => (Object.hasOwn(attrs, name) ? attrs[name]! : null),
    hasAttribute: (name: string) => Object.hasOwn(attrs, name),
    classList: { contains: (c: string) => (attrs.class ?? '').split(/\s+/).includes(c) },
  } as unknown as Element;
}

describe('shouldSuppressTouchChrome (R06)', () => {
  it('suppresses touch/pen contextmenu on UI chrome buttons and rows', () => {
    expect(shouldSuppressTouchChrome([el('span'), el('button')], 'touch')).toBe(true);
    expect(shouldSuppressTouchChrome([el('div', { 'data-ui-chrome': '' })], 'pen')).toBe(true);
    expect(shouldSuppressTouchChrome([el('div', { 'data-today-row': '' })], 'touch')).toBe(true);
  });

  it('never suppresses mouse or keyboard contextmenu', () => {
    expect(shouldSuppressTouchChrome([el('button')], 'mouse')).toBe(false);
    expect(shouldSuppressTouchChrome([el('button')], '')).toBe(false);
  });

  it('always exempts inputs, textareas, contenteditable, and data-selectable inside chrome', () => {
    expect(shouldSuppressTouchChrome([el('input'), el('button')], 'touch')).toBe(false);
    expect(shouldSuppressTouchChrome([el('textarea'), el('div', { 'data-ui-chrome': '' })], 'touch')).toBe(false);
    expect(shouldSuppressTouchChrome([el('p', { 'data-selectable': '' }), el('div', { 'data-today-row': '' })], 'touch')).toBe(false);
    expect(shouldSuppressTouchChrome([el('div', { contenteditable: 'true' }), el('button')], 'touch')).toBe(false);
  });
});
