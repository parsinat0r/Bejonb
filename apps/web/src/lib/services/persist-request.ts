export async function requestPersistentStorage(): Promise<void> {
  // A denied or unavailable request leaves ordinary IndexedDB storage usable.
  try {
    await globalThis.navigator?.storage?.persist?.();
  } catch {
    // The snapshot committed before this request was made.
  }
}
