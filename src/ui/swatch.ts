import type { Code, ColorId } from '../core/rules.ts';
import { COLORS } from './colors.ts';
import { h } from './dom.ts';
import { icon } from './icons.ts';

export const COLOR_IDS = Object.keys(COLORS).map(Number) as ColorId[];

/**
 * Farbstein mit Kürzel und Symbol; das Stylesheet zeigt je nach Einstellung und
 * Ort eines davon. Für Screenreader steht der Name daneben im Text.
 */
export function swatch(color: ColorId): HTMLElement {
  const { label, fill, ink, symbol } = COLORS[color];
  return h(
    'span',
    { class: 'swatch', style: `--fill:${fill};--label:${ink}`, 'aria-hidden': 'true' },
    h('span', { class: 'abbreviation' }, label),
    icon(symbol),
  );
}

export function codeText(code: Code): string {
  return code.map((color) => COLORS[color].name).join(', ');
}

/** Kompakte Darstellung in einer Zeile. */
export function miniCode(code: Code): DocumentFragment {
  const fragment = document.createDocumentFragment();
  fragment.append(
    h('span', { class: 'mini-code', title: codeText(code) }, ...code.map(swatch)),
    h('span', { class: 'visually-hidden' }, codeText(code)),
  );
  return fragment;
}

/** Alle acht Farben mit Namen. */
export function palette(): HTMLElement {
  return h(
    'ul',
    { class: 'palette', 'aria-label': 'Verfügbare Farben' },
    ...COLOR_IDS.map((color) => h('li', {}, swatch(color), h('span', {}, COLORS[color].name))),
  );
}
