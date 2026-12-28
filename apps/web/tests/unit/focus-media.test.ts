import { describe, expect, it, vi } from 'vitest';
import { createFocusMedia } from '../../src/lib/services/focus-media';
import { showNotification } from '../../src/lib/services/notifications';
import type { FocusRecord } from '../../src/lib/domain/engine/focus-timer';

const sampleRecord: FocusRecord = {
  sessionId: 'f1',
  itemId: 'i1',
  occurrenceDate: '2026-12-25',
  occurrenceKey: 'ONCE',
  localDate: '2026-12-25',
  title: 'زیست',
  config: { mode: 'POMODORO', workMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, totalRounds: 4 },
  phase: 'WORK',
  round: 1,
  anchor: { kind: 'running', endsAt: 1_000_000 },
  plannedMinutes: 25,
  startedAt: 0,
  finishedAt: null,
  completed: false,
};

function fakeAudio() {
  const plays: string[] = [];
  const pauses: string[] = [];
  const created: Array<{ src: string; loop: boolean; preload: string }> = [];
  return {
    plays,
    pauses,
    created,
    make(src: string, loop: boolean) {
      const el = { src, loop, preload: 'none', paused: true };
      created.push(el);
      return {
        get src() { return el.src; },
        set src(v: string) { el.src = v; },
        loop,
        preload: 'none',
        async play() { el.paused = false; plays.push(el.src); },
        pause() { el.paused = true; pauses.push(el.src); },
        currentTime: 0,
      };
    },
  };
}

const manifest = {
  ambient: { rain: '/audio/amb_rain.m4a', brown: '/audio/amb_brown.m4a', white: '/audio/amb_white.m4a', wind: '/audio/amb_wind.m4a' },
  chime: { bell: '/audio/sfx_finish_bell.m4a', chime: '/audio/sfx_finish_chime.m4a', ping: '/audio/sfx_finish_ping.m4a' },
};

describe('createFocusMedia (Task 5.3 + W03)', () => {
  it('fetches no media manifest or audio while off, and reuses one ambient element on tap', async () => {
    const fetchFn = vi.fn(async () => ({ ok: true, json: async () => manifest }));
    const audio = fakeAudio();
    const media = createFocusMedia({ fetchFn, createAudio: audio.make, soundEnabled: () => true });

    await media.setAmbient('off');
    expect(fetchFn).not.toHaveBeenCalled();
    expect(audio.created).toHaveLength(0);

    await media.unlock();
    await media.setAmbient('rain');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(audio.plays).toEqual(['/audio/amb_rain.m4a']);

    await media.setAmbient('brown');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(audio.created).toHaveLength(1);
    expect(audio.plays).toEqual(['/audio/amb_rain.m4a', '/audio/amb_brown.m4a']);

    await media.setAmbient('off');
    expect(audio.pauses.length).toBeGreaterThanOrEqual(1);
    media.dispose();
  });

  it('plays finish chime only when sound is enabled and never throws on play rejection', async () => {
    let enabled = false;
    const fetchFn = vi.fn(async () => ({ ok: true, json: async () => manifest }));
    const createAudio = vi.fn(() => ({
      src: '',
      loop: false,
      preload: 'none',
      play: vi.fn(async () => { throw new Error('Autoplay blocked'); }),
      pause: vi.fn(),
      currentTime: 0,
    }));
    const media = createFocusMedia({ fetchFn, createAudio, soundEnabled: () => enabled });

    await media.playFinish('bell');
    expect(fetchFn).not.toHaveBeenCalled();

    enabled = true;
    await expect(media.playFinish('bell')).resolves.toBe(false);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('handles absent wakeLock, absent MediaSession, and denied notifications without failing', async () => {
    const media = createFocusMedia({
      fetchFn: vi.fn(async () => ({ ok: true, json: async () => manifest })),
      soundEnabled: () => true,
      wakeLock: undefined,
      mediaSession: undefined,
      notification: undefined,
    });
    await expect(media.acquireWakeLock()).resolves.toBeUndefined();
    expect(() => media.releaseWakeLock()).not.toThrow();
    expect(() => media.setLockScreen(sampleRecord, 60_000)).not.toThrow();
    expect(() => media.clearLockScreen()).not.toThrow();
    expect(await media.requestNotificationPermission()).toBe('unsupported');
    expect(() => media.notify('WORK')).not.toThrow();
    media.dispose();
  });

  it('clears previous MediaSession handlers before registering new ones and releases wake lock', async () => {
    const release = vi.fn(async () => {});
    const request = vi.fn(async () => ({ release }));
    const setActionHandler = vi.fn();
    const mediaSession = { metadata: null as unknown, playbackState: 'none' as MediaSessionPlaybackState, setActionHandler };
    const media = createFocusMedia({
      fetchFn: vi.fn(async () => ({ ok: true, json: async () => manifest })),
      soundEnabled: () => true,
      wakeLock: { request },
      mediaSession,
    });

    await media.acquireWakeLock();
    await media.acquireWakeLock();
    expect(request).toHaveBeenCalledTimes(1);

    media.setLockScreen(sampleRecord, 120_000);
    expect(setActionHandler).toHaveBeenCalledWith('play', null);
    expect(setActionHandler).toHaveBeenCalledWith('pause', null);
    expect(mediaSession.playbackState).toBe('playing');

    media.clearLockScreen();
    media.releaseWakeLock();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('invalidates stale fetch/play continuations on off or dispose (R03)', async () => {
    let resolveFirstFetch!: (res: { ok: boolean; json(): Promise<unknown> }) => void;
    const fetchFn = vi.fn().mockImplementationOnce(() => new Promise((r) => { resolveFirstFetch = r; }));
    const audio = fakeAudio();
    const media = createFocusMedia({ fetchFn, createAudio: audio.make, soundEnabled: () => true });

    const pendingRain = media.setAmbient('rain');
    await media.setAmbient('off');
    resolveFirstFetch({ ok: true, json: async () => manifest });
    await pendingRain;
    expect(audio.plays).toHaveLength(0);
    media.dispose();
  });

  it('keeps session playback when a stale preview shares its element (R03)', async () => {
    const pending: Array<() => void> = [];
    const play = vi.fn(() => new Promise<void>((resolve) => pending.push(resolve)));
    const pause = vi.fn();
    const media = createFocusMedia({
      fetchFn: async () => ({ ok: true, json: async () => manifest }),
      createAudio: (src, loop) => ({ src, loop, preload: 'none', currentTime: 0, play, pause }),
    });
    await media.unlock();

    const preview = media.setAmbient('rain');
    await vi.waitFor(() => expect(play).toHaveBeenCalledTimes(1));
    const session = media.setAmbient('rain');
    await vi.waitFor(() => expect(play).toHaveBeenCalledTimes(2));
    pending[0]!();
    pending[1]!();
    await expect(preview).resolves.toBe(false);
    await expect(session).resolves.toBe(true);
    expect(pause).not.toHaveBeenCalled();

    media.stopAudio();
    expect(pause).toHaveBeenCalledTimes(1);
    media.dispose();
  });

  it('resets failed non-OK manifest fetch so a retry succeeds (R03)', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce({ ok: false, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: true, json: async () => manifest });
    const audio = fakeAudio();
    const media = createFocusMedia({ fetchFn, createAudio: audio.make, soundEnabled: () => true });

    expect(await media.setAmbient('wind')).toBe(false);
    expect(await media.setAmbient('wind')).toBe(true);
    expect(audio.plays).toEqual(['/audio/amb_wind.m4a']);
    media.dispose();
  });

  it('releases late wake-lock sentinel and clears metadata/playbackState on dispose (R03)', async () => {
    const release = vi.fn(async () => {});
    let resolveSentinel!: (s: { release(): Promise<void> }) => void;
    const request = vi.fn(() => new Promise<{ release(): Promise<void> }>((r) => { resolveSentinel = r; }));
    const setActionHandler = vi.fn();
    const mediaSession = { metadata: { title: 't' } as unknown, playbackState: 'playing' as MediaSessionPlaybackState, setActionHandler };
    const media = createFocusMedia({
      fetchFn: vi.fn(async () => ({ ok: true, json: async () => manifest })),
      soundEnabled: () => true,
      wakeLock: { request },
      mediaSession,
    });

    const acquiring = media.acquireWakeLock();
    media.dispose();
    resolveSentinel({ release });
    await acquiring;

    expect(release).toHaveBeenCalledTimes(1);
    expect(mediaSession.metadata).toBeNull();
    expect(mediaSession.playbackState).toBe('none');
  });

  it('returns false when ambient play rejects so UI can show retry without blocking (R03)', async () => {
    const fetchFn = vi.fn(async () => ({ ok: true, json: async () => manifest }));
    const createAudio = vi.fn(() => ({
      src: '',
      loop: true,
      preload: 'none',
      play: vi.fn(async () => { throw new Error('blocked'); }),
      pause: vi.fn(),
      currentTime: 0,
    }));
    const media = createFocusMedia({ fetchFn, createAudio, soundEnabled: () => true });
    expect(await media.setAmbient('rain')).toBe(false);
    media.dispose();
  });
});

describe('showNotification adapter', () => {
  it('prefers ServiceWorkerRegistration.showNotification and never prompts when denied', async () => {
    const swShow = vi.fn(async () => {});
    const result = await showNotification('تمرکز', { body: 'زمان استراحت' }, {
      permission: 'granted',
      getRegistration: async () => ({ showNotification: swShow }),
    });
    expect(result).toBe(true);
    expect(swShow).toHaveBeenCalledWith('تمرکز', { body: 'زمان استراحت' });

    const denied = await showNotification('تمرکز', { body: 'x' }, {
      permission: 'denied',
      getRegistration: async () => ({ showNotification: swShow }),
    });
    expect(denied).toBe(false);
    expect(swShow).toHaveBeenCalledTimes(1);
  });
});
