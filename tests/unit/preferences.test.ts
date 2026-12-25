import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES, loadPreferences, savePreferences } from '../../src/ui/preferences.ts';

function fakeStorage(initial: string | null = null): () => Pick<Storage, 'getItem' | 'setItem'> {
  let value = initial;
  return () => ({ getItem: () => value, setItem: (_key, next) => void (value = next) });
}
const blocked = (): never => {
  throw new Error('gesperrt');
};

describe('Einstellungen', () => {
  it('beginnt mit Systemeinstellung und ohne Symbole', () => {
    expect(loadPreferences(fakeStorage())).toEqual({ theme: 'system', symbols: false });
  });

  it('liest gespeicherte Werte wieder ein', () => {
    const storage = fakeStorage();
    expect(savePreferences(storage, { theme: 'dark', symbols: true })).toBe(true);
    expect(loadPreferences(storage)).toEqual({ theme: 'dark', symbols: true });
  });

  it.each(['kein JSON', 'null', '[]', '{"theme":"bunt","symbols":"ja"}'])('ersetzt Ungültiges: %s', (text) => {
    expect(loadPreferences(fakeStorage(text))).toEqual(DEFAULT_PREFERENCES);
  });

  it('kommt ohne Speicher aus', () => {
    expect(loadPreferences(blocked)).toEqual(DEFAULT_PREFERENCES);
    expect(savePreferences(blocked, DEFAULT_PREFERENCES)).toBe(false);
  });
});
