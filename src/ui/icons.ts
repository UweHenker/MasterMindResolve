import type { SymbolId } from './colors.ts';

const SVG = 'http://www.w3.org/2000/svg';

/** Gezeichnet statt als Schriftzeichen, damit sie auf jedem System gleich aussehen. */
const PATHS = {
  star: 'M12 2l3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7l-6.3 3.6 1.5-7.1L1.8 9.4l7.2-.8z',
  triangle: 'M12 3l10 18H2z',
  square: 'M4 4h16v16H4z',
  diamond: 'M12 1.5L22.5 12 12 22.5 1.5 12z',
  heart: 'M12 21.5C5 16 2 12.5 2 8.5A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 10 2.5c0 4-3 7.5-10 13z',
  plus: 'M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z',
  circle: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  cross: 'M6 2.5l6 6 6-6L21.5 6l-6 6 6 6-3.5 3.5-6-6-6 6L2.5 18l6-6-6-6z',
  // Bedienelemente
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM3.5 4.9l1.4-1.4 2.9 2.9-1.4 1.4zM16.2 17.6l1.4-1.4 2.9 2.9-1.4 1.4zM3.5 19.1l2.9-2.9 1.4 1.4-2.9 2.9zM16.2 6.4l2.9-2.9 1.4 1.4-2.9 2.9z',
  moon: 'M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11z',
  system: 'M2 4h20v13H2zM4 6v9h16V6zM8 19h8v2H8z',
  settings: 'M3 6h9v2H3zM18 6h3v2h-3zM13 4h4v6h-4zM3 16h3v2H3zM12 16h9v2h-9zM7 14h4v6H7z',
} as const satisfies Record<SymbolId, string> & Record<string, string>;

export type IconId = keyof typeof PATHS;

export function icon(id: IconId): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.dataset.icon = id;
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', PATHS[id]);
  path.setAttribute('fill-rule', 'evenodd');
  svg.append(path);
  return svg;
}
