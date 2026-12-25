import type { ColorId } from '../core/rules.ts';

export type SymbolId = 'star' | 'triangle' | 'square' | 'diamond' | 'heart' | 'plus' | 'circle' | 'cross';

export interface ColorStyle {
  readonly name: string;
  /** Kürzel für kleine Felder ohne Farbnamen, damit die Farbe nicht die einzige Information ist. */
  readonly label: string;
  readonly fill: string;
  /** Schrift- und Symbolfarbe auf der Füllung. */
  readonly ink: string;
  /** Optionales Symbol, siehe Einstellungen. */
  readonly symbol: SymbolId;
}

const DARK = '#000000';
const LIGHT = '#FFFFFF';

/** Darstellung der Farb-IDs; Regeln und Löser kennen nur die IDs 0 bis 7. */
export const COLORS: Readonly<Record<ColorId, ColorStyle>> = {
  0: { name: 'Rot', label: 'Ro', fill: '#E53935', ink: DARK, symbol: 'star' },
  1: { name: 'Gelb', label: 'Ge', fill: '#FDD835', ink: DARK, symbol: 'triangle' },
  2: { name: 'Grün', label: 'Gn', fill: '#2E7D32', ink: LIGHT, symbol: 'square' },
  3: { name: 'Blau', label: 'Bl', fill: '#1565FF', ink: LIGHT, symbol: 'diamond' },
  4: { name: 'Violett', label: 'Vi', fill: '#8E24AA', ink: LIGHT, symbol: 'heart' },
  5: { name: 'Braun', label: 'Br', fill: '#795548', ink: LIGHT, symbol: 'plus' },
  6: { name: 'Weiß', label: 'We', fill: '#FFFFFF', ink: DARK, symbol: 'circle' },
  7: { name: 'Grau', label: 'Ga', fill: '#808080', ink: DARK, symbol: 'cross' },
};
