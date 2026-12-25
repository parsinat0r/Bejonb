import type { Page } from '@playwright/test';

export const ALL_TOUR_SECTIONS = [
  'today',
  'calendar',
  'plan',
  'review',
  'analytics',
  'focus',
  'ai',
  'settings',
  'editor',
  'story',
] as const;

export type TourSection = (typeof ALL_TOUR_SECTIONS)[number];

/** Preseeds device-local guidance keys in IndexedDB `kv` without touching `state` or `demo_state`. */
export async function seedGuidanceDecisions(
  page: Page,
  options: {
    tours?: readonly TourSection[];
    installSuppressed?: boolean;
  } = {},
): Promise<void> {
  const tours = options.tours ?? ALL_TOUR_SECTIONS;
  const installSuppressed = options.installSuppressed ?? true;
  await page.evaluate(
    ({ tourList, suppressInstall }) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('bejonb', 1);
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('kv', 'readwrite');
          const store = tx.objectStore('kv');
          for (const section of tourList) {
            store.put(
              { version: 1, stepId: 'done', status: 'completed', updatedAt: Date.now() },
              `tour:v1:${section}`,
            );
          }
          if (suppressInstall) {
            store.put(
              {
                version: 1,
                suppressed: true,
                installed: false,
                lastShownAt: Date.now(),
                nextEligibleDate: null,
              },
              'install:v1',
            );
          }
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => {
            db.close();
            reject(tx.error);
          };
        };
      }),
    { tourList: tours, suppressInstall: installSuppressed },
  );
}
