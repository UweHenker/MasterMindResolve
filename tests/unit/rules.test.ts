import { describe, expect, it } from 'vitest';
import {
  ALL_CODES,
  codeAt,
  codesEqual,
  indexOfCode,
  isValidCode,
  parseCode,
  serializeCode,
} from '../../src/core/rules.ts';

describe('Codes', () => {
  it('erzeugt genau 6.720 eindeutige gültige Codes', () => {
    expect(ALL_CODES).toHaveLength(6720);
    expect(new Set(ALL_CODES.map(serializeCode)).size).toBe(6720);
    expect(ALL_CODES.every(isValidCode)).toBe(true);
  });

  it('erzeugt sie in fester, aufsteigender Reihenfolge', () => {
    const keys = ALL_CODES.map(serializeCode);
    expect(keys).toEqual(keys.toSorted());
    expect(keys[0]).toBe('01234');
    expect(keys.at(-1)).toBe('76543');
  });

  it.each([
    ['zu kurz', [0, 1, 2, 3]],
    ['zu lang', [0, 1, 2, 3, 4, 5]],
    ['Wiederholung', [0, 1, 2, 3, 3]],
    ['Farbe zu groß', [0, 1, 2, 3, 8]],
    ['negative Farbe', [-1, 1, 2, 3, 4]],
    ['keine ganze Zahl', [0.5, 1, 2, 3, 4]],
    ['Text statt Zahl', ['0', 1, 2, 3, 4]],
    ['kein Array', '01234'],
    ['null', null],
  ])('lehnt ab: %s', (_, value) => {
    expect(isValidCode(value)).toBe(false);
  });

  it('beachtet die Reihenfolge', () => {
    expect(codesEqual([0, 1, 2, 3, 4], [0, 1, 2, 3, 4])).toBe(true);
    expect(codesEqual([0, 1, 2, 3, 4], [1, 0, 2, 3, 4])).toBe(false);
  });

  it('lässt sich verlustfrei als Text und Index darstellen', () => {
    for (const [index, code] of ALL_CODES.entries()) {
      expect(parseCode(serializeCode(code))).toEqual(code);
      expect(indexOfCode(code)).toBe(index);
    }
    expect(parseCode('01233')).toBeNull();
    expect(parseCode('0123')).toBeNull();
    expect(parseCode('01239')).toBeNull();
    expect(() => codeAt(6720)).toThrow(RangeError);
  });
});
