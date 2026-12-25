import { describe, expect, it } from 'vitest';
import { COLORS } from '../../src/ui/colors.ts';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

describe('Farbpalette', () => {
  it('entspricht der Vorgabe aus #17', () => {
    expect(Object.values(COLORS).map(({ name, fill, symbol }) => [name, fill, symbol])).toEqual([
      ['Rot', '#E53935', 'star'],
      ['Gelb', '#FDD835', 'triangle'],
      ['Grün', '#2E7D32', 'square'],
      ['Blau', '#1565FF', 'diamond'],
      ['Violett', '#8E24AA', 'heart'],
      ['Braun', '#795548', 'plus'],
      ['Weiß', '#FFFFFF', 'circle'],
      ['Grau', '#808080', 'cross'],
    ]);
  });

  it.each(Object.values(COLORS))('Kürzel und Symbol sind auf $name lesbar', ({ fill, ink }) => {
    const [dark, light] = [luminance(fill), luminance(ink)].sort((a, b) => a - b) as [number, number];
    expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  it('hat eindeutige Kürzel', () => {
    expect(new Set(Object.values(COLORS).map(({ label }) => label)).size).toBe(8);
  });
});
