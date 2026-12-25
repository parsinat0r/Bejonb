import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { createUndoQueue as create } from '../../src/lib/state/undo.svelte';

let queue: ReturnType<typeof create>;
beforeEach(() => { vi.useFakeTimers(); queue = create(); });
afterEach(() => { queue.dispose(); vi.useRealTimers(); });

it('undoes exactly once even when called twice before the promise resolves', async () => {
  const run = vi.fn(async () => {});
  const expire = vi.fn();
  queue.push('ذخیره شد', run, expire);
  const entry = queue.current;
  expect(entry?.label).toBe('ذخیره شد');
  await Promise.all([queue.run(entry!), queue.run(entry!)]);
  await vi.advanceTimersByTimeAsync(6000);
  expect(run).toHaveBeenCalledTimes(1);
  expect(expire).not.toHaveBeenCalled();
});

it('keeps queue order and expires once each on timeout, dismissal and overflow', async () => {
  const timeout = vi.fn();
  const dropped = vi.fn();
  const dismissed = vi.fn();
  queue.push('first', async () => {}, timeout);
  queue.push('second', async () => {}, dropped);
  queue.push('third', async () => {}, dismissed);
  queue.push('fourth', async () => {});
  expect(queue.current?.label).toBe('first');
  expect(dropped).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(5999);
  expect(timeout).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(queue.current?.label).toBe('third');
  expect(timeout).toHaveBeenCalledTimes(1);
  const entry = queue.current;
  queue.dismiss(entry!);
  queue.dismiss(entry!);
  expect(dismissed).toHaveBeenCalledTimes(1);
  expect(queue.current?.label).toBe('fourth');
});

it('coalesces consecutive plain operations and undoes both in reverse order', async () => {
  const order: string[] = [];
  queue.push('جابجا شد', async () => { order.push('first'); });
  queue.push('جابجا شد', async () => { order.push('second'); });
  expect(queue.current).toBeDefined();
  await queue.run(queue.current!);
  expect(order).toEqual(['second', 'first']);
  expect(queue.current).toBeUndefined();
});

it('keeps entries with cleanup separate even when their labels match', async () => {
  const expire = vi.fn();
  queue.push('حذف شد', async () => {}, expire);
  queue.push('حذف شد', async () => {}, expire);
  const first = queue.current;
  expect(first).toBeDefined();
  await queue.run(first!);
  expect(queue.current).toBeDefined();
  expect(queue.current).not.toBe(first);
  await vi.advanceTimersByTimeAsync(6000);
  expect(expire).toHaveBeenCalledTimes(1);
});

it('releases pending cleanup if the queue is destroyed and an in-flight undo fails', async () => {
  const expiry = vi.fn();
  let reject!: (error: Error) => void;
  queue.push('حذف شد', () => new Promise((_resolve, fail) => { reject = fail; }), expiry);
  const running = queue.run(queue.current!);
  queue.dispose();
  expect(expiry).not.toHaveBeenCalled();
  reject(new Error('Write rejected'));
  await expect(running).rejects.toThrow('Write rejected');
  expect(expiry).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(6000);
  expect(expiry).toHaveBeenCalledTimes(1);
});

it('keeps the inverse of each reviewed batch separate', async () => {
  const first = vi.fn(async () => {});
  const second = vi.fn(async () => {});
  queue.push('انتقال گروهی انجام شد', first, undefined, { coalesce: false });
  queue.push('انتقال گروهی انجام شد', second, undefined, { coalesce: false });
  await queue.run(queue.current!);
  expect(first).toHaveBeenCalledOnce();
  expect(second).not.toHaveBeenCalled();
  await queue.run(queue.current!);
  expect(second).toHaveBeenCalledOnce();
});

it('tracks nested modal depth and pauses expiry until all modals close (W11)', async () => {
  const expire = vi.fn();
  queue.enterModal();
  expect(queue.modalOpen).toBe(true);
  queue.push('انجام شد', async () => {}, expire);
  queue.enterModal();
  await vi.advanceTimersByTimeAsync(10_000);
  expect(expire).not.toHaveBeenCalled();

  queue.leaveModal();
  expect(queue.modalOpen).toBe(true);
  await vi.advanceTimersByTimeAsync(7_000);
  expect(expire).not.toHaveBeenCalled();

  queue.leaveModal();
  expect(queue.modalOpen).toBe(false);
  await vi.advanceTimersByTimeAsync(5_999);
  expect(expire).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(expire).toHaveBeenCalledTimes(1);
});
