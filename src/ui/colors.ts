import type { ColorId } from '../core/rules.ts';

export interface ColorStyle {
  readonly name: string;
  /** Kürzel auf jedem Feld, damit die Farbe nicht die einzige Information ist. */
  readonly label: string;
  readonly fill: string;
  readonly ink: string;
}

const DARK = '#1b2430';
const LIGHT = '#ffffff';

/** Darstellung der Farb-IDs; die Reihenfolge entspricht den IDs 0 bis 7. */
export const COLORS: Readonly<Record<ColorId, ColorStyle>> = {
  0: { name: 'Rot', label: 'Ro', fill: '#c4122f', ink: LIGHT },
  1: { name: 'Orange', label: 'Or', fill: '#f28c28', ink: DARK },
  2: { name: 'Gelb', label: 'Ge', fill: '#f7d000', ink: DARK },
  3: { name: 'Grün', label: 'Gr', fill: '#1f7a3a', ink: LIGHT },
  4: { name: 'Türkis', label: 'Tü', fill: '#5fd0c5', ink: DARK },
  5: { name: 'Blau', label: 'Bl', fill: '#1f3fa8', ink: LIGHT },
  6: { name: 'Violett', label: 'Vi', fill: '#8a45c4', ink: LIGHT },
  7: { name: 'Rosa', label: 'Rs', fill: '#f8bcd4', ink: DARK },
};
