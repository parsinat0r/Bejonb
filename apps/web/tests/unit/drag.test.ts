import { describe, expect, it } from 'vitest';
import { trackDrag } from '../../src/lib/motion/drag';

type Listener = (event: Record<string, unknown>) => void;

function fakeHandle() {
  const listeners = new Map<string, Set<Listener>>();
  const styleValues = new Map<string, string>();
  const style = {
    willChange: '',
    setProperty(name: string, value: string) {
      styleValues.set(name, value);
    },
    removeProperty(name: string) {
      styleValues.delete(name);
      if (name === 'will-change') style.willChange = '';
    },
    getPropertyValue(name: string) {
      return styleValues.get(name) ?? '';
    },
  };
  const captured = new Set<number>();
  const released: number[] = [];
  const handle = {
    style,
    captured,
    released,
    addEventListener(type: string, listener: Listener) {
      const set = listeners.get(type) ?? new Set<Listener>();
      set.add(listener);
      listeners.set(type, set);
    },
    removeEventListener(type: string, listener: Listener) {
      listeners.get(type)?.delete(listener);
    },
    setPointerCapture(id: number) {
      captured.add(id);
    },
    releasePointerCapture(id: number) {
      if (!captured.has(id)) throw new Error(`pointer ${id} is not captured`);
      captured.delete(id);
      released.push(id);
    },
    dispatch(type: string, event: Record<string, unknown> = {}) {
      const payload = { pointerId: 1, pointerType: 'touch', button: 0, ...event };
      for (const listener of [...(listeners.get(type) ?? [])]) listener(payload);
    },
    listenerCount() {
      let count = 0;
      for (const set of listeners.values()) count += set.size;
      return count;
    },
  };
  return handle;
}

function event(axis: 'x' | 'y', position: number, timeStamp: number, extra: Record<string, unknown> = {}) {
  return {
    timeStamp,
    ...(axis === 'x' ? { clientX: position, clientY: 0 } : { clientX: 0, clientY: position }),
    ...extra,
  };
}

describe('trackDrag', () => {
  it('caches the initial point, tracks offsets, applies will-change and settles on release', () => {
    const handle = fakeHandle();
    const moves: number[] = [];
    const settles: Array<[number, number]> = [];
    let cancels = 0;
    let commits = 0;

    const stop = trackDrag(
      handle as unknown as HTMLElement,
      {
        onMove: (offset) => moves.push(offset),
        onSettle: (offset, velocity) => {
          commits += 1;
          settles.push([offset, velocity]);
        },
        onCancel: () => {
          cancels += 1;
        },
      },
      { axis: 'y' },
    );

    handle.dispatch('pointerdown', event('y', 100, 1000, { pointerId: 7 }));
    expect(handle.style.willChange).toBe('transform');
    expect([...handle.captured]).toEqual([7]);

    handle.dispatch('pointermove', event('y', 140, 1016, { pointerId: 7 }));
    handle.dispatch('pointermove', event('y', 170, 1032, { pointerId: 7 }));
    expect(moves).toEqual([40, 70]);
    expect(commits).toBe(0);

    handle.dispatch('pointerup', event('y', 175, 1040, { pointerId: 7 }));
    expect(cancels).toBe(0);
    expect(commits).toBe(1);
    expect(settles[0]![0]).toBe(75);
    expect(settles[0]![1]).toBeGreaterThan(0);
    expect(handle.style.willChange).toBe('');
    expect(handle.captured.size).toBe(0);
    expect(handle.released).toEqual([7]);

    stop();
    expect(handle.listenerCount()).toBe(0);
  });

  it('defers capture until a horizontal gesture crosses slop, preserving taps and vertical scroll', () => {
    const handle = fakeHandle();
    const moves: number[] = [];
    let cancelled = 0;
    let settled = 0;
    const stop = trackDrag(
      handle as unknown as HTMLElement,
      { onMove: (offset) => moves.push(offset), onSettle: () => { settled++; }, onCancel: () => { cancelled++; } },
      { axis: 'x', axisLock: 8 },
    );
    handle.dispatch('pointerdown', event('x', 100, 1));
    expect(handle.captured.size).toBe(0);
    handle.dispatch('pointermove', event('x', 105, 10));
    expect(moves).toEqual([]);
    handle.dispatch('pointerup', event('x', 105, 20));
    expect(settled).toBe(0);

    handle.dispatch('pointerdown', event('x', 100, 25));
    handle.dispatch('pointermove', event('x', 104, 35, { clientY: 10 }));
    handle.dispatch('pointermove', event('x', 140, 45, { clientY: 12 }));
    expect(cancelled).toBe(2);
    expect(moves).toEqual([]);

    handle.dispatch('pointerdown', event('x', 100, 50));
    handle.dispatch('pointermove', event('x', 108, 60));
    expect([...handle.captured]).toEqual([1]);
    expect(moves).toEqual([8]);
    handle.dispatch('pointerup', event('x', 128, 70));
    expect(settled).toBe(1);
    expect(handle.captured.size).toBe(0);
    stop();
  });

  it('uses the cached initial point instead of reading layout on each move', () => {
    const handle = fakeHandle();
    const moves: number[] = [];
    const stop = trackDrag(
      handle as unknown as HTMLElement,
      { onMove: (offset) => moves.push(offset), onSettle: () => {}, onCancel: () => {} },
      { axis: 'y' },
    );
    handle.dispatch('pointerdown', event('y', 50, 1));
    // No getBoundingClientRect exists on the fake handle: caching is mandatory.
    handle.dispatch('pointermove', event('y', 90, 10));
    handle.dispatch('pointermove', event('y', 20, 20));
    expect(moves).toEqual([40, -30]);
    stop();
  });

  it('a second pointerdown aborts the previous gesture and the released position wins', () => {
    const handle = fakeHandle();
    const moves: number[] = [];
    const settles: Array<[number, number]> = [];
    let cancels = 0;

    const stop = trackDrag(
      handle as unknown as HTMLElement,
      {
        onMove: (offset) => moves.push(offset),
        onSettle: (offset, velocity) => settles.push([offset, velocity]),
        onCancel: () => {
          cancels += 1;
        },
      },
      { axis: 'y' },
    );

    handle.dispatch('pointerdown', event('y', 100, 1000, { pointerId: 1 }));
    handle.dispatch('pointermove', event('y', 150, 1016, { pointerId: 1 }));
    expect(moves).toEqual([50]);

    // The interrupting pointerdown cancels the first gesture immediately.
    handle.dispatch('pointerdown', event('y', 300, 1100, { pointerId: 2 }));
    expect(cancels).toBe(1);
    expect(handle.released).toEqual([1]);
    expect([...handle.captured]).toEqual([2]);
    expect(handle.style.willChange).toBe('transform');

    // Events from the cancelled pointer no longer move or settle anything.
    handle.dispatch('pointermove', event('y', 900, 1110, { pointerId: 1 }));
    handle.dispatch('pointerup', event('y', 900, 1120, { pointerId: 1 }));
    expect(moves).toEqual([50]);
    expect(settles).toEqual([]);

    handle.dispatch('pointermove', event('y', 340, 1130, { pointerId: 2 }));
    handle.dispatch('pointerup', event('y', 365, 1150, { pointerId: 2 }));
    expect(moves).toEqual([50, 40]);
    expect(settles).toHaveLength(1);
    expect(settles[0]![0]).toBe(65);
    expect(settles[0]![1]).toBeGreaterThan(0);
    expect(handle.style.willChange).toBe('');
    expect(handle.captured.size).toBe(0);

    stop();
    expect(handle.listenerCount()).toBe(0);
  });

  it('pointercancel and lostpointercapture cancel, release capture and clean up', () => {
    for (const exitEvent of ['pointercancel', 'lostpointercapture']) {
      const handle = fakeHandle();
      let cancels = 0;
      let settles = 0;
      const stop = trackDrag(
        handle as unknown as HTMLElement,
        {
          onMove: () => {},
          onSettle: () => {
            settles += 1;
          },
          onCancel: () => {
            cancels += 1;
          },
        },
        { axis: 'y' },
      );
      handle.dispatch('pointerdown', event('y', 100, 1, { pointerId: 3 }));
      handle.dispatch('pointermove', event('y', 130, 9, { pointerId: 3 }));
      handle.dispatch(exitEvent, event('y', 130, 12, { pointerId: 3 }));
      expect(cancels, exitEvent).toBe(1);
      expect(settles, exitEvent).toBe(0);
      expect(handle.style.willChange, exitEvent).toBe('');
      expect(handle.captured.size, exitEvent).toBe(0);
      handle.dispatch('pointerup', event('y', 130, 20, { pointerId: 3 }));
      expect(settles, exitEvent).toBe(0);
      expect(cancels, exitEvent).toBe(1);
      stop();
    }
  });

  it('does not report a flick after the pointer has paused before release', () => {
    const handle = fakeHandle();
    const settles: Array<[number, number]> = [];
    const stop = trackDrag(
      handle as unknown as HTMLElement,
      { onMove: () => {}, onSettle: (offset, velocity) => settles.push([offset, velocity]), onCancel: () => {} },
      { axis: 'y' },
    );
    handle.dispatch('pointerdown', event('y', 100, 100));
    handle.dispatch('pointermove', event('y', 155, 110));
    handle.dispatch('pointerup', event('y', 155, 230));
    expect(settles).toEqual([[55, 0]]);
    stop();
  });

  it('uses the pointerup coordinates when they differ from the last pointermove', () => {
    const handle = fakeHandle();
    const settles: Array<[number, number]> = [];
    const stop = trackDrag(
      handle as unknown as HTMLElement,
      { onMove: () => {}, onSettle: (offset, velocity) => settles.push([offset, velocity]), onCancel: () => {} },
      { axis: 'y' },
    );
    handle.dispatch('pointerdown', event('y', 100, 100, { pointerId: 1 }));
    handle.dispatch('pointermove', event('y', 120, 108, { pointerId: 1 }));
    handle.dispatch('pointerup', event('y', 160, 124, { pointerId: 1 }));
    expect(settles).toHaveLength(1);
    expect(settles[0]![0]).toBe(60);
    stop();
  });

  it('uses the x axis for horizontal drags and ignores other pointers', () => {
    const handle = fakeHandle();
    const moves: number[] = [];
    const stop = trackDrag(
      handle as unknown as HTMLElement,
      { onMove: (offset) => moves.push(offset), onSettle: () => {}, onCancel: () => {} },
      { axis: 'x' },
    );
    handle.dispatch('pointerdown', event('x', 200, 1, { pointerId: 5 }));
    handle.dispatch('pointerdown', event('x', 999, 2, { pointerId: 6, button: 2, pointerType: 'mouse' }));
    handle.dispatch('pointermove', event('x', 240, 10, { pointerId: 5 }));
    handle.dispatch('pointermove', event('x', 999, 11, { pointerId: 6 }));
    expect(moves).toEqual([40]);
    expect([...handle.captured]).toEqual([5]);
    stop();
  });

  it('never commits during movement and cleanup cancels an in-flight gesture', () => {
    const handle = fakeHandle();
    let cancels = 0;
    let commits = 0;
    const stop = trackDrag(
      handle as unknown as HTMLElement,
      {
        onMove: () => {},
        onSettle: () => {
          commits += 1;
        },
        onCancel: () => {
          cancels += 1;
        },
      },
      { axis: 'y' },
    );
    handle.dispatch('pointerdown', event('y', 10, 1, { pointerId: 9 }));
    handle.dispatch('pointermove', event('y', 40, 8, { pointerId: 9 }));
    handle.dispatch('pointermove', event('y', 70, 16, { pointerId: 9 }));
    expect(commits).toBe(0);
    expect(cancels).toBe(0);

    stop();
    expect(cancels).toBe(1);
    expect(handle.style.willChange).toBe('');
    expect(handle.captured.size).toBe(0);
    expect(handle.listenerCount()).toBe(0);
    handle.dispatch('pointermove', event('y', 100, 20, { pointerId: 9 }));
    handle.dispatch('pointerup', event('y', 100, 24, { pointerId: 9 }));
    expect(commits).toBe(0);
    expect(cancels).toBe(1);
  });

  it('accepts callbacks passed through options as overrides', () => {
    const handle = fakeHandle();
    const moves: number[] = [];
    const stop = trackDrag(
      handle as unknown as HTMLElement,
      { onMove: () => {}, onSettle: () => {}, onCancel: () => {} },
      { axis: 'y', onMove: (offset) => moves.push(offset) },
    );
    handle.dispatch('pointerdown', event('y', 0, 1));
    handle.dispatch('pointermove', event('y', 25, 5));
    expect(moves).toEqual([25]);
    stop();
  });
});
