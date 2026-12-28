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


// Seed the same device decisions a returning user makes before the first app navigation.
export function guidanceStorageState(origin: string, {
  tours = ALL_TOUR_SECTIONS,
  installSuppressed = true,
}: {
  tours?: readonly (typeof ALL_TOUR_SECTIONS)[number][];
  installSuppressed?: boolean;
} = {}) {
  const records: { key: string; value: object }[] = tours.map((section) => ({
    key: `tour:v1:${section}`,
    value: { version: 1, stepId: 'done', status: 'completed', updatedAt: 1 },
  }));
  if (installSuppressed) {
    records.push({
      key: 'install:v1',
      value: { version: 1, suppressed: true, installed: false, lastShownAt: 1, nextEligibleDate: null },
    });
  }
  return {
    cookies: [],
    origins: [{
      origin: new URL(origin).origin,
      localStorage: [],
      indexedDB: [{
        name: 'bejonb',
        version: 1,
        stores: [
          { name: 'kv', autoIncrement: false, indexes: [], records },
          { name: 'attachments', keyPath: 'name', autoIncrement: false, indexes: [], records: [] },
        ],
      }],
    }],
  };
}
