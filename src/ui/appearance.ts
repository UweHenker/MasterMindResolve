import { h } from './dom.ts';
import { icon, type IconId } from './icons.ts';
import { loadPreferences, savePreferences, THEMES, type Preferences, type Theme } from './preferences.ts';
import { palette } from './swatch.ts';

const THEME_NAMES: Record<Theme, string> = { system: 'System', light: 'Hell', dark: 'Dunkel' };
const THEME_ICONS: Record<Theme, IconId> = { system: 'system', light: 'sun', dark: 'moon' };

export interface Appearance {
  /** Schaltet in der Kopfzeile reihum zwischen System, Hell und Dunkel. */
  readonly themeButton: HTMLButtonElement;
  /** Inhalt des Einstellungsdialogs; Änderungen wirken sofort. */
  settings(): HTMLElement;
}

/**
 * Wendet Erscheinungsbild und Symboloption über Attribute am Wurzelelement an.
 * Nichts wird neu gezeichnet, eine begonnene Bewertung bleibt also erhalten.
 */
export function createAppearance(): Appearance {
  const storage = (): Storage => window.localStorage;
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  let preferences = loadPreferences(storage);

  const themeButton = h('button', {
    type: 'button',
    class: 'icon-button',
    click: () => {
      const next = THEMES[(THEMES.indexOf(preferences.theme) + 1) % THEMES.length]!;
      change({ theme: next });
    },
  });

  function apply(): void {
    const { theme, symbols } = preferences;
    const root = document.documentElement;
    root.dataset.theme = theme === 'system' ? (systemDark.matches ? 'dark' : 'light') : theme;
    root.toggleAttribute('data-symbols', symbols);
    const label = `Erscheinungsbild: ${THEME_NAMES[theme]}`;
    themeButton.setAttribute('aria-label', label);
    themeButton.title = label;
    themeButton.replaceChildren(icon(THEME_ICONS[theme]));
  }

  function change(next: Partial<Preferences>): boolean {
    preferences = { ...preferences, ...next };
    apply();
    return savePreferences(storage, preferences);
  }

  systemDark.addEventListener('change', apply);
  apply();

  return {
    themeButton,
    settings() {
      const note = h('p', { class: 'message', role: 'status' });
      const set = (next: Partial<Preferences>): void => {
        note.textContent = change(next)
          ? ''
          : 'Der Speicher ist nicht verfügbar. Die Einstellung gilt nur, bis du die App schließt oder neu lädst.';
      };
      return h(
        'div',
        { class: 'settings' },
        h(
          'fieldset',
          {},
          h('legend', {}, 'Erscheinungsbild'),
          h(
            'div',
            { class: 'segments' },
            ...THEMES.map((theme) =>
              h(
                'label',
                {},
                h('input', {
                  type: 'radio',
                  name: 'theme',
                  value: theme,
                  checked: preferences.theme === theme,
                  change: () => set({ theme }),
                }),
                h('span', {}, icon(THEME_ICONS[theme]), THEME_NAMES[theme]),
              ),
            ),
          ),
        ),
        h(
          'label',
          { class: 'switch' },
          h('span', {}, 'Symbole auf den Farben'),
          h('input', {
            type: 'checkbox',
            role: 'switch',
            checked: preferences.symbols,
            change: (event) => set({ symbols: (event.target as HTMLInputElement).checked }),
          }),
        ),
        palette(),
        note,
      );
    },
  };
}
