import { firstRunPreferences } from '../domain/model';
import { openRepository } from '../data/repository';
import type { Repository, RepositoryOptions } from '../data/repository';
import { toWebPreferences } from '../settings/preferences';

export function createAppState(options: Omit<RepositoryOptions, 'createState'> = {}) {
  let repository = $state.raw<Repository | null>(null);
  let opening: Promise<Repository> | undefined;

  return {
    get repository() { return repository; },
    get subjects() { return repository?.subjects() ?? []; },
    get items() { return repository?.items() ?? []; },
    get completions() { return repository?.completions() ?? {}; },
    get goalEvents() { return repository?.goalEvents() ?? []; },
    get activePlan() { return repository?.activePlan() ?? null; },
    get dayOverrides() { return repository?.dayOverrides() ?? {}; },
    get sessions() { return repository?.sessions() ?? []; },
    get errorCards() { return repository?.errorCards() ?? []; },
    get mocks() { return repository?.mocks() ?? []; },
    get preferences() { return repository?.preferences() ?? firstRunPreferences(); },
    get webPreferences() { return toWebPreferences(repository?.preferences() ?? null); },
    boot(): Promise<Repository> {
      opening ??= openRepository({
        ...options,
        createState(initial) {
          let snapshot = $state.raw(initial);
          return {
            get snapshot() { return snapshot; },
            set snapshot(next) { snapshot = next; },
          };
        },
      }).then((opened) => {
        repository = opened;
        return opened;
      }, (error: unknown) => {
        opening = undefined;
        throw error;
      });
      return opening;
    },
  };
}

export const app = createAppState();
