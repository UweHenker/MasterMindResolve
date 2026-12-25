export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export interface Preferences {
  readonly theme: Theme;
  /** Symbole zusätzlich zu den Farben. */
  readonly symbols: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = { theme: 'system', symbols: false };

const KEY = 'farbcode-loeser.einstellungen';

/** Als Funktion, weil schon der Zugriff auf localStorage gesperrt sein kann. */
type StorageSource = () => Pick<Storage, 'getItem' | 'setItem'>;

/** Liest die Einstellungen; Fehlendes und Ungültiges wird durch den Standard ersetzt. */
export function loadPreferences(storage: StorageSource): Preferences {
  try {
    const stored = JSON.parse(storage().getItem(KEY) ?? '{}') as Partial<Record<keyof Preferences, unknown>> | null;
    return {
      theme: THEMES.find((theme) => theme === stored?.theme) ?? DEFAULT_PREFERENCES.theme,
      symbols: stored?.symbols === true,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

/** Liefert false, wenn die Einstellungen nur bis zum Schließen gelten. */
export function savePreferences(storage: StorageSource, preferences: Preferences): boolean {
  try {
    storage().setItem(KEY, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}
