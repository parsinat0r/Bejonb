/**
 * Pointer drag tracking with plain callbacks. No framework state, no store
 * setter during pointermove and no layout reads after pointerdown.
 */
export interface DragCallbacks {
  onMove(offset: number): void;
  onSettle(offset: number, velocity: number): void;
  onCancel(): void;
}

export interface DragOptions {
  axis: 'x' | 'y';
  axisLock?: number;
  onMove?: (offset: number) => void;
  onSettle?: (offset: number, velocity: number) => void;
  onCancel?: () => void;
}

const VELOCITY_SMOOTHING = 0.4;
const RELEASE_PAUSE_MS = 80;

export function trackDrag(handle: HTMLElement, callbacks: DragCallbacks, options: DragOptions): () => void {
  const axis = options.axis;
  const axisLock = options.axisLock ?? 0;
  const move = options.onMove ?? callbacks.onMove;
  const settle = options.onSettle ?? callbacks.onSettle;
  const cancel = options.onCancel ?? callbacks.onCancel;

  let activePointerId: number | null = null;
  let startCoord = 0;
  let startCross = 0;
  let locked = false;
  let lastCoord = 0;
  let lastOffset = 0;
  let lastTime = 0;
  let lastVelocity = 0;
  let previousWillChange = '';

  const stamp = (event: Event): number => {
    const time = event.timeStamp;
    return Number.isFinite(time) && time > 0 ? time : performance.now();
  };

  const coord = (event: PointerEvent): number | null => {
    const value = axis === 'x' ? event.clientX : event.clientY;
    return Number.isFinite(value) ? value : null;
  };

  const cross = (event: PointerEvent): number => axis === 'x' ? event.clientY : event.clientX;

  const capture = (pointerId: number): void => {
    try {
      if (typeof handle.setPointerCapture === 'function') handle.setPointerCapture(pointerId);
    } catch {
      // The pointer may already be gone; moves still arrive while it is over the handle.
    }
  };

  const release = (pointerId: number): void => {
    try {
      if (typeof handle.releasePointerCapture === 'function') handle.releasePointerCapture(pointerId);
    } catch {
      // Already released (e.g. pointercancel) is fine.
    }
  };

  const applyWillChange = (): void => {
    previousWillChange = handle.style.willChange;
    handle.style.willChange = 'transform';
  };

  const removeWillChange = (): void => {
    if (previousWillChange) {
      handle.style.willChange = previousWillChange;
    } else if (typeof handle.style.removeProperty === 'function') {
      handle.style.removeProperty('will-change');
    } else {
      handle.style.willChange = '';
    }
    previousWillChange = '';
  };

  const updateVelocity = (position: number, time: number): number => {
    const dt = time - lastTime;
    if (dt > 0) {
      const instant = (position - lastCoord) / dt;
      lastVelocity =
        lastVelocity === 0
          ? instant
          : lastVelocity * (1 - VELOCITY_SMOOTHING) + instant * VELOCITY_SMOOTHING;
    }
    lastCoord = position;
    lastTime = time;
    return lastVelocity;
  };

  const finishSettle = (offset: number, velocity: number): void => {
    if (activePointerId === null) return;
    const pointerId = activePointerId;
    activePointerId = null;
    if (locked) release(pointerId);
    locked = false;
    removeWillChange();
    settle(offset, velocity);
  };

  const abortActive = (): void => {
    if (activePointerId === null) return;
    const pointerId = activePointerId;
    activePointerId = null;
    if (locked) release(pointerId);
    locked = false;
    removeWillChange();
    cancel();
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const position = coord(event);
    if (position === null) return;

    // A new primary pointer interrupts the previous gesture; only the new one wins.
    if (activePointerId !== null) abortActive();

    activePointerId = event.pointerId;
    startCoord = position;
    startCross = cross(event);
    locked = axisLock === 0;
    lastCoord = position;
    lastOffset = 0;
    lastTime = stamp(event);
    lastVelocity = 0;
    applyWillChange();
    if (locked) capture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (activePointerId === null || event.pointerId !== activePointerId) return;
    const position = coord(event);
    if (position === null) return;
    lastOffset = position - startCoord;
    if (!locked) {
      const along = Math.abs(lastOffset);
      const across = Math.abs(cross(event) - startCross);
      if (across >= axisLock && across > along) {
        abortActive();
        return;
      }
      if (along < axisLock) return;
      locked = true;
      capture(event.pointerId);
    }
    updateVelocity(position, stamp(event));
    move(lastOffset);
  };

  const onPointerUp = (event: PointerEvent): void => {
    if (activePointerId === null || event.pointerId !== activePointerId) return;
    const position = coord(event);
    if (!locked) {
      abortActive();
      return;
    }
    let offset = lastOffset;
    let velocity = lastVelocity;
    if (position !== null) {
      offset = position - startCoord;
      const time = stamp(event);
      velocity = position === lastCoord && time - lastTime >= RELEASE_PAUSE_MS
        ? 0
        : updateVelocity(position, time);
    }
    finishSettle(offset, velocity);
  };

  const onPointerCancel = (event: PointerEvent): void => {
    if (activePointerId === null || event.pointerId !== activePointerId) return;
    abortActive();
  };

  const onLostPointerCapture = (event: PointerEvent): void => {
    if (event.target && event.target !== handle) return;
    if (activePointerId === null || event.pointerId !== activePointerId) return;
    abortActive();
  };

  const onPointerLeave = (event: PointerEvent): void => {
    if (!locked && event.pointerId === activePointerId) abortActive();
  };

  handle.addEventListener('pointerdown', onPointerDown);
  handle.addEventListener('pointermove', onPointerMove);
  handle.addEventListener('pointerup', onPointerUp);
  handle.addEventListener('pointercancel', onPointerCancel);
  handle.addEventListener('pointerleave', onPointerLeave);
  handle.addEventListener('lostpointercapture', onLostPointerCapture);

  return () => {
    handle.removeEventListener('pointerdown', onPointerDown);
    handle.removeEventListener('pointermove', onPointerMove);
    handle.removeEventListener('pointerup', onPointerUp);
    handle.removeEventListener('pointercancel', onPointerCancel);
    handle.removeEventListener('pointerleave', onPointerLeave);
    handle.removeEventListener('lostpointercapture', onLostPointerCapture);
    if (activePointerId !== null) abortActive();
  };
}
