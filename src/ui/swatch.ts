import type { Code, ColorId } from '../core/rules.ts';
import { COLORS } from './colors.ts';
import { h } from './dom.ts';

export const COLOR_IDS = Object.keys(COLORS).map(Number) as ColorId[];

/** Farbfeld mit Kürzel; für Screenreader steht der Name daneben im Text. */
export function swatch(color: ColorId): HTMLElement {
  const { label, fill, ink } = COLORS[color];
  return h('span', { class: 'swatch', style: `--fill:${fill};--label:${ink}`, 'aria-hidden': 'true' }, label);
}

export function codeText(code: Code): string {
  return code.map((color) => COLORS[color].name).join(', ');
}

/** Kompakte Darstellung in einer Zeile. */
export function miniCode(code: Code): DocumentFragment {
  const fragment = document.createDocumentFragment();
  fragment.append(
    h('span', { class: 'mini-code' }, ...code.map(swatch)),
    h('span', { class: 'visually-hidden' }, codeText(code)),
  );
  return fragment;
}
