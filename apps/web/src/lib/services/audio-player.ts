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

  function loadManifest(): Promise<MediaManifest | null> {
    manifestPromise ??= fetchFn('/focus-media.json')
      .then((res) => (res.ok ? (res.json() as Promise<MediaManifest>) : null))
      .catch(() => {
        manifestPromise = undefined;
        return null;
      });
    return manifestPromise;
  }

  return {
    async unlock() {
      // Manifest is only loaded once a user explicitly taps a sound control.
      await loadManifest();
    },
    async setAmbient(mode: AmbientMode) {
      if (mode === 'off') {
        ambientEl?.pause();
        return;
      }
      const manifest = await loadManifest();
      const url = manifest?.ambient[mode];
      if (!url) return;
      if (!ambientEl) {
        ambientEl = createAudio(url, true);
      } else if (ambientEl.src !== url) {
        ambientEl.pause();
        ambientEl.src = url;
      }
      try {
        await ambientEl.play();
      } catch {
        // Autoplay or offline uncached asset never blocks the focus clock.
      }
    },
    async playFinish(style: FinishBellStyle) {
      if (!soundEnabled()) return;
      const manifest = await loadManifest();
      const url = manifest?.chime[style];
      if (!url) return;
      if (!chimeEl) chimeEl = createAudio(url, false);
      else chimeEl.src = url;
      chimeEl.currentTime = 0;
      try {
        await chimeEl.play();
      } catch {
        // Chime failure never blocks session settlement.
      }
    },
    dispose() {
      ambientEl?.pause();
      ambientEl = null;
      chimeEl?.pause();
      chimeEl = null;
    },
  };
}
