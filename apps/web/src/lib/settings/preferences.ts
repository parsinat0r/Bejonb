import type { OccasionCategory } from '../domain/date/occasions';
import { firstRunPreferences, type UniversalPreferences } from '../domain/model';
import { accentIds, type AccentId } from '../theme/theme-contract';

export type WebPreferences = Omit<
  UniversalPreferences,
  'dynamicColor' | 'reminderHour' | 'reminderMinute' | 'dailyFocusGoalMinutes' | 'accentPreset' | 'enabledOccasionCategories'
> & {
  dailyFocusGoalMinutes: number;
  accentPreset: AccentId;
  enabledOccasionCategories: OccasionCategory[];
};

export type PreferenceChange = {
  [K in keyof WebPreferences]: { key: K; value: WebPreferences[K] };
}[keyof WebPreferences];

const DARK_MODES = new Set<WebPreferences['darkMode']>(['system', 'light', 'dark']);
const AMBIENT_MODES = new Set<WebPreferences['ambientNoiseMode']>(['off', 'rain', 'wind', 'brown', 'white']);
const BELL_STYLES = new Set<WebPreferences['finishBellStyle']>(['chime', 'bell', 'ping']);
const ACCENT_IDS = new Set<AccentId>(accentIds);
const KNOWN_CATEGORIES = new Set<OccasionCategory>(
  firstRunPreferences().enabledOccasionCategories as OccasionCategory[],
);

const BOOLEAN_KEYS = new Set<keyof WebPreferences>([
  'oledBlack',
  'calmMotion',
  'soundEffectsEnabled',
  'floorShieldDefault',
  'reminderEnabled',
  'reviewBoxEnabled',
  'fabOnRight',
]);

function validGoalMinutes(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 720;
}

export function toWebPreferences(raw: Partial<UniversalPreferences> | null): WebPreferences {
  const base = firstRunPreferences();
  const src = raw ?? {};
  const darkMode = typeof src.darkMode === 'string' && DARK_MODES.has(src.darkMode as WebPreferences['darkMode'])
    ? (src.darkMode as WebPreferences['darkMode'])
    : base.darkMode;
  const accentPreset = typeof src.accentPreset === 'string' && ACCENT_IDS.has(src.accentPreset as AccentId)
    ? (src.accentPreset as AccentId)
    : 'bejonb';
  const ambientNoiseMode = typeof src.ambientNoiseMode === 'string'
    && AMBIENT_MODES.has(src.ambientNoiseMode as WebPreferences['ambientNoiseMode'])
    ? (src.ambientNoiseMode as WebPreferences['ambientNoiseMode'])
    : base.ambientNoiseMode;
  const finishBellStyle = typeof src.finishBellStyle === 'string'
    && BELL_STYLES.has(src.finishBellStyle as WebPreferences['finishBellStyle'])
    ? (src.finishBellStyle as WebPreferences['finishBellStyle'])
    : base.finishBellStyle;
  const dailyFocusGoalMinutes = validGoalMinutes(src.dailyFocusGoalMinutes) ? src.dailyFocusGoalMinutes : 0;

  let enabledOccasionCategories: OccasionCategory[];
  if (Array.isArray(src.enabledOccasionCategories)) {
    const seen = new Set<OccasionCategory>();
    for (const entry of src.enabledOccasionCategories) {
      if (typeof entry === 'string' && KNOWN_CATEGORIES.has(entry as OccasionCategory)) {
        seen.add(entry as OccasionCategory);
      }
    }
    enabledOccasionCategories = [...seen];
  } else {
    enabledOccasionCategories = [...(base.enabledOccasionCategories as OccasionCategory[])];
  }

  return {
    darkMode,
    oledBlack: typeof src.oledBlack === 'boolean' ? src.oledBlack : base.oledBlack,
    calmMotion: typeof src.calmMotion === 'boolean' ? src.calmMotion : base.calmMotion,
    accentPreset,
    soundEffectsEnabled: typeof src.soundEffectsEnabled === 'boolean' ? src.soundEffectsEnabled : base.soundEffectsEnabled,
    ambientNoiseMode,
    finishBellStyle,
    floorShieldDefault: typeof src.floorShieldDefault === 'boolean' ? src.floorShieldDefault : base.floorShieldDefault,
    reminderEnabled: typeof src.reminderEnabled === 'boolean' ? src.reminderEnabled : base.reminderEnabled,
    enabledOccasionCategories,
    reviewBoxEnabled: typeof src.reviewBoxEnabled === 'boolean' ? src.reviewBoxEnabled : base.reviewBoxEnabled,
    fabOnRight: typeof src.fabOnRight === 'boolean' ? src.fabOnRight : base.fabOnRight,
    dailyFocusGoalMinutes,
  };
}

export function mergeStoredPreferences(
  current: UniversalPreferences,
  change: PreferenceChange,
): UniversalPreferences {
  const { key, value } = change;
  if (BOOLEAN_KEYS.has(key)) {
    if (typeof value !== 'boolean') throw new RangeError(`Preference ${key} must be boolean`);
    return { ...current, [key]: value };
  }
  switch (key) {
    case 'darkMode':
      if (!DARK_MODES.has(value)) throw new RangeError(`Invalid darkMode: ${String(value)}`);
      return { ...current, darkMode: value };
    case 'accentPreset':
      if (!ACCENT_IDS.has(value)) throw new RangeError(`Invalid accentPreset: ${String(value)}`);
      return { ...current, accentPreset: value };
    case 'ambientNoiseMode':
      if (!AMBIENT_MODES.has(value)) throw new RangeError(`Invalid ambientNoiseMode: ${String(value)}`);
      return { ...current, ambientNoiseMode: value };
    case 'finishBellStyle':
      if (!BELL_STYLES.has(value)) throw new RangeError(`Invalid finishBellStyle: ${String(value)}`);
      return { ...current, finishBellStyle: value };
    case 'dailyFocusGoalMinutes':
      if (!validGoalMinutes(value)) throw new RangeError(`Invalid dailyFocusGoalMinutes: ${String(value)}`);
      return { ...current, dailyFocusGoalMinutes: value };
    case 'enabledOccasionCategories': {
      if (!Array.isArray(value)) throw new RangeError('enabledOccasionCategories must be an array');
      const next: string[] = [];
      const seen = new Set<string>();
      for (const cat of value) {
        if (!KNOWN_CATEGORIES.has(cat)) throw new RangeError(`Unknown occasion category: ${String(cat)}`);
        if (!seen.has(cat)) {
          seen.add(cat);
          next.push(cat);
        }
      }
      // Retain unfamiliar strings written by newer Android clients across unrelated edits.
      for (const existing of current.enabledOccasionCategories ?? []) {
        if (!KNOWN_CATEGORIES.has(existing as OccasionCategory) && !seen.has(existing)) {
          seen.add(existing);
          next.push(existing);
        }
      }
      return { ...current, enabledOccasionCategories: next };
    }
    default:
      throw new RangeError(`Unsupported preference key: ${String(key)}`);
  }
}
