export type AmbientMode = 'off' | 'rain' | 'brown' | 'white' | 'wind';
export type FinishBellStyle = 'chime' | 'bell' | 'ping';

export interface MediaManifest {
  ambient: Record<Exclude<AmbientMode, 'off'>, string>;
  chime: Record<FinishBellStyle, string>;
}

export interface AudioElementLike {
  src: string;
  loop: boolean;
  preload: string;
  currentTime: number;
  play(): Promise<void>;
  pause(): void;
  removeAttribute?(name: string): void;
  load?(): void;
}

export interface FetchLike {
  (url: string): Promise<{ ok: boolean; json(): Promise<unknown> }>;
}

export function defaultCreateAudio(src: string, loop: boolean): AudioElementLike {
  const el = new Audio(src);
  el.loop = loop;
  el.preload = 'none';
  return el;
}

function normalizeUrl(url: string): string {
  try {
    return typeof location !== 'undefined' ? new URL(url, location.href).href : url;
  } catch {
    return url;
  }
}

function silenceElement(el: AudioElementLike | null) {
  if (!el) return;
  try { el.pause(); } catch { /* noop */ }
  try { el.currentTime = 0; } catch { /* noop */ }
  try {
    el.removeAttribute?.('src');
    el.load?.();
  } catch { /* noop */ }
}

export function createAudioPlayer(options: {
  fetchFn?: FetchLike;
  createAudio?: (src: string, loop: boolean) => AudioElementLike;
  soundEnabled?: () => boolean;
} = {}) {
  const fetchFn: FetchLike = options.fetchFn ?? ((url) => fetch(url));
  const createAudio = options.createAudio ?? defaultCreateAudio;
  const soundEnabled = options.soundEnabled ?? (() => true);

  let manifestPromise: Promise<MediaManifest | null> | undefined;
  let ambientEl: AudioElementLike | null = null;
  let chimeEl: AudioElementLike | null = null;
  let generation = 0;
  let disposed = false;

  function loadManifest(): Promise<MediaManifest | null> {
    if (manifestPromise) return manifestPromise;
    manifestPromise = fetchFn('/focus-media.json')
      .then((res) => {
        if (!res.ok) {
          manifestPromise = undefined;
          return null;
        }
        return res.json() as Promise<MediaManifest>;
      })
      .catch(() => {
        manifestPromise = undefined;
        return null;
      });
    return manifestPromise;
  }

  function stopAmbient() {
    silenceElement(ambientEl);
    ambientEl = null;
  }

  function stopChime() {
    silenceElement(chimeEl);
    chimeEl = null;
  }

  return {
    async unlock() {
      // Manifest is only loaded once a user explicitly taps a sound control.
      if (disposed) return;
      await loadManifest();
    },
    async setAmbient(mode: AmbientMode): Promise<boolean> {
      const token = ++generation;
      if (mode === 'off' || disposed) {
        stopAmbient();
        return true;
      }
      const manifest = await loadManifest();
      if (disposed || token !== generation) return false;
      const url = manifest?.ambient[mode];
      if (!url) return false;
      const normalized = normalizeUrl(url);
      if (!ambientEl) {
        ambientEl = createAudio(url, true);
      } else if (normalizeUrl(ambientEl.src) !== normalized) {
        ambientEl.pause();
        ambientEl.src = url;
        ambientEl.currentTime = 0;
      }
      const target = ambientEl;
      try {
        await target.play();
        if (disposed || token !== generation) {
          // A newer selection may already own the same element.
          if (ambientEl !== target) silenceElement(target);
          return false;
        }
        return true;
      } catch {
        // Autoplay or offline uncached asset never blocks the focus clock.
        if (token === generation && ambientEl === target) stopAmbient();
        return false;
      }
    },
    async playFinish(style: FinishBellStyle): Promise<boolean> {
      if (disposed || !soundEnabled()) return false;
      const token = generation;
      stopAmbient();
      const manifest = await loadManifest();
      if (disposed || token !== generation || !soundEnabled()) return false;
      const url = manifest?.chime[style];
      if (!url) return false;
      stopChime();
      const target = createAudio(url, false);
      chimeEl = target;
      target.currentTime = 0;
      try {
        await target.play();
        if (disposed || token !== generation) {
          silenceElement(target);
          if (chimeEl === target) chimeEl = null;
          return false;
        }
        return true;
      } catch {
        if (chimeEl === target) stopChime();
        return false;
      }
    },
    stop() {
      generation++;
      stopAmbient();
      stopChime();
    },
    dispose() {
      disposed = true;
      generation++;
      stopAmbient();
      stopChime();
    },
  };
}
