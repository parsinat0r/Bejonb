import { get } from 'svelte/store';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const registerSW = vi.fn();
vi.mock('virtual:pwa-register', () => ({
  registerSW: (...args: unknown[]) => registerSW(...args),
}));

interface RegisterOptions {
  immediate?: boolean;
  onNeedRefresh?: () => void;
  onOfflineReady?: () => void;
}

function setupEnv(readyState: DocumentReadyState = 'loading') {
  const idleCallbacks: Array<(deadline: { didTimeout: boolean; timeRemaining: () => number }) => void> =
    [];
  const loadListeners: Array<() => void> = [];
  const windowStub = {
    requestIdleCallback: vi.fn((callback: (typeof idleCallbacks)[number]) => {
      idleCallbacks.push(callback);
      return idleCallbacks.length;
    }),
    setTimeout: vi.fn(),
    addEventListener: vi.fn((type: string, callback: () => void) => {
      if (type === 'load') loadListeners.push(callback);
    }),
  };
  vi.stubGlobal('window', windowStub);
  vi.stubGlobal('document', { readyState });
  return { idleCallbacks, loadListeners, windowStub };
}

beforeEach(() => {
  vi.resetModules();
  registerSW.mockReset();
  vi.unstubAllGlobals();
});

describe('service worker registration and update gate', () => {
  it('waits for load, then requestIdleCallback, before registering', async () => {
    const env = setupEnv('loading');
    const update = vi.fn().mockResolvedValue(undefined);
    registerSW.mockReturnValue(update);
    const { registerServiceWorker } = await import('../../src/lib/services/pwa');

    registerServiceWorker(() => {});
    expect(registerSW).not.toHaveBeenCalled();
    expect(env.windowStub.addEventListener).toHaveBeenCalledWith('load', expect.any(Function), {
      once: true,
    });

    env.loadListeners[0]!();
    expect(env.windowStub.requestIdleCallback).toHaveBeenCalledTimes(1);
    expect(registerSW).not.toHaveBeenCalled();

    env.idleCallbacks[0]!({ didTimeout: false, timeRemaining: () => 50 });
    expect(registerSW).toHaveBeenCalledTimes(1);
    const options = registerSW.mock.calls[0]![0] as RegisterOptions;
    expect(options.immediate).toBe(false);
    expect(typeof options.onNeedRefresh).toBe('function');
    expect(typeof options.onOfflineReady).toBe('function');
    expect(update).not.toHaveBeenCalled();
  });

  it('schedules idle registration immediately when the document has already loaded', async () => {
    const env = setupEnv('complete');
    registerSW.mockReturnValue(vi.fn().mockResolvedValue(undefined));
    const { registerServiceWorker } = await import('../../src/lib/services/pwa');

    registerServiceWorker(() => {});
    expect(env.windowStub.addEventListener).not.toHaveBeenCalled();
    expect(env.windowStub.requestIdleCallback).toHaveBeenCalledTimes(1);
    expect(registerSW).not.toHaveBeenCalled();
  });

  it('falls back to setTimeout when requestIdleCallback is missing', async () => {
    const env = setupEnv('complete');
    const setTimeoutSpy = vi.fn((callback: () => void) => {
      callback();
    });
    const windowStub = {
      setTimeout: setTimeoutSpy,
      addEventListener: vi.fn(),
    };
    vi.stubGlobal('window', windowStub);
    registerSW.mockReturnValue(vi.fn().mockResolvedValue(undefined));
    const { registerServiceWorker } = await import('../../src/lib/services/pwa');

    registerServiceWorker(() => {});
    expect(setTimeoutSpy).toHaveBeenCalledTimes(1);
    expect(registerSW).toHaveBeenCalledTimes(1);
    expect(env.idleCallbacks).toHaveLength(0);
  });

  it('keeps a pending update behind updateReady and activates only on explicit request', async () => {
    const env = setupEnv('complete');
    const update = vi.fn().mockResolvedValue(undefined);
    registerSW.mockReturnValue(update);
    const { activateUpdate, registerServiceWorker, updateReady } = await import(
      '../../src/lib/services/pwa'
    );
    const onUpdate = vi.fn();
    registerServiceWorker(onUpdate);
    env.idleCallbacks[0]!({ didTimeout: false, timeRemaining: () => 50 });

    const options = registerSW.mock.calls[0]![0] as RegisterOptions;
    expect(get(updateReady)).toBe(false);
    expect(onUpdate).not.toHaveBeenCalled();

    options.onNeedRefresh!();
    expect(get(updateReady)).toBe(true);
    expect(onUpdate).toHaveBeenCalledTimes(1);
    // The worker must not be activated as a side effect of being ready.
    expect(update).not.toHaveBeenCalled();

    await activateUpdate();
    expect(update).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith(true);
    expect(get(updateReady)).toBe(false);
  });

  it('does nothing when activating without a pending update', async () => {
    const env = setupEnv('complete');
    const update = vi.fn().mockResolvedValue(undefined);
    registerSW.mockReturnValue(update);
    const { activateUpdate, registerServiceWorker } = await import('../../src/lib/services/pwa');

    await activateUpdate();
    expect(update).not.toHaveBeenCalled();

    registerServiceWorker(() => {});
    env.idleCallbacks[0]!({ didTimeout: false, timeRemaining: () => 50 });
    const options = registerSW.mock.calls[0]![0] as RegisterOptions;
    options.onOfflineReady!();
    await activateUpdate();
    expect(update).not.toHaveBeenCalled();
  });

  it('notifies later subscribers at once when an update is already pending', async () => {
    const env = setupEnv('complete');
    registerSW.mockReturnValue(vi.fn().mockResolvedValue(undefined));
    const { registerServiceWorker, updateReady } = await import('../../src/lib/services/pwa');
    registerServiceWorker(() => {});
    env.idleCallbacks[0]!({ didTimeout: false, timeRemaining: () => 50 });
    const options = registerSW.mock.calls[0]![0] as RegisterOptions;
    options.onNeedRefresh!();
    expect(get(updateReady)).toBe(true);

    const later = vi.fn();
    registerServiceWorker(later);
    expect(later).toHaveBeenCalledTimes(1);
    expect(registerSW).toHaveBeenCalledTimes(1);
    expect(env.idleCallbacks).toHaveLength(1);
  });
});
