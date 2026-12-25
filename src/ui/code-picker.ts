import { CODE_LENGTH, isValidCode, type Code, type ColorId } from '../core/rules.ts';
import { COLORS } from './colors.ts';
import { h } from './dom.ts';
import { COLOR_IDS, swatch } from './swatch.ts';

export interface CodePicker {
  readonly element: HTMLElement;
  /**
   * Liefert die Auswahl oder null, wenn nichts gewählt ist. Bei einer
   * unvollständigen Auswahl zeigt er eine Meldung und liefert 'incomplete'.
   */
  read(): Code | null | 'incomplete';
}

/** Auswahl des eigenen Codes: Farben antippen füllt die Positionen von links. */
export function codePicker(initial: Code | null): CodePicker {
  const slots: (ColorId | null)[] = initial ? [...initial] : Array<null>(CODE_LENGTH).fill(null);

  const message = h('p', { class: 'message', role: 'status' });
  const showMessage = (text: string, isError = false): void => {
    message.textContent = text;
    message.classList.toggle('is-error', isError);
  };

  const toggle = (color: ColorId): void => {
    const position = slots.indexOf(color);
    const target = position >= 0 ? position : slots.indexOf(null);
    if (target < 0) {
      return showMessage('Alle fünf Positionen sind belegt. Entferne zuerst eine Farbe.', true);
    }
    slots[target] = position >= 0 ? null : color;
    showMessage('');
    refresh();
  };

  const slotButtons = slots.map((_, index) =>
    h('button', {
      type: 'button',
      class: 'slot',
      click: () => {
        const color = slots[index];
        if (color === null || color === undefined) return;
        toggle(color);
        // Das geleerte Feld ist nicht mehr fokussierbar.
        colorButtons[color]?.focus();
      },
    }),
  );
  const colorButtons = COLOR_IDS.map((color) =>
    h(
      'button',
      { type: 'button', class: 'color-choice', click: () => toggle(color) },
      swatch(color),
      COLORS[color].name,
    ),
  );
  const clear = h(
    'button',
    {
      type: 'button',
      class: 'small',
      click: () => {
        slots.fill(null);
        showMessage('');
        refresh();
        colorButtons[0]?.focus();
      },
    },
    'Auswahl leeren',
  );

  function refresh(): void {
    slotButtons.forEach((button, index) => {
      const color = slots[index] ?? null;
      button.disabled = color === null;
      const hidden = (text: string): HTMLElement => h('span', { class: 'visually-hidden' }, text);
      button.replaceChildren(
        ...(color === null
          ? [hidden('Position '), String(index + 1), hidden(': leer')]
          : [swatch(color), hidden(`Position ${index + 1}: ${COLORS[color].name} entfernen`)]),
      );
    });
    colorButtons.forEach((button, color) => {
      button.setAttribute('aria-pressed', String(slots.includes(color as ColorId)));
    });
    clear.hidden = slots.every((color) => color === null);
  }
  refresh();

  return {
    element: h(
      'div',
      { class: 'code-picker' },
      h('div', { class: 'slots', role: 'group', 'aria-label': 'Dein Code' }, ...slotButtons),
      h('div', { class: 'color-choices', role: 'group', 'aria-label': 'Farben' }, ...colorButtons),
      message,
      clear,
    ),
    read() {
      if (isValidCode(slots)) return [...slots] as unknown as Code;
      const missing = slots.filter((color) => color === null).length;
      if (missing === CODE_LENGTH) return null;
      showMessage(
        `Es ${missing === 1 ? 'fehlt noch eine Farbe' : `fehlen noch ${missing} Farben`}. Ergänze deinen Code oder leere die Auswahl.`,
        true,
      );
      return 'incomplete';
    },
  };
}
