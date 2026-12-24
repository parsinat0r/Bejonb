// Pointer events can arrive faster than paint. Keep only the latest offset.
export function gestureFrame(write: (offset: number) => void) {
  let frame: number | undefined;
  let latest = 0;

  return {
    move(offset: number) {
      latest = offset;
      frame ??= requestAnimationFrame(() => {
        frame = undefined;
        write(latest);
      });
    },
    cancel() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
    },
  };
}
