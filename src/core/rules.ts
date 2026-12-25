/** Spielregeln und Datenmodell. Farbnamen und Darstellung liegen in der UI-Schicht. */

export const COLOR_COUNT = 8;
export const CODE_LENGTH = 5;

/** Stabile Farb-ID von 0 bis 7. */
export type ColorId = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Geordnetes Tupel aus fünf unterschiedlichen Farb-IDs. */
export type Code = readonly [ColorId, ColorId, ColorId, ColorId, ColorId];

/** Bewertung: black = Farbe und Position richtig, white = nur Farbe richtig. */
export interface Feedback {
  readonly black: number;
  readonly white: number;
}

export function isColorId(value: unknown): value is ColorId {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < COLOR_COUNT;
}

export function isValidCode(value: unknown): value is Code {
  return (
    Array.isArray(value) &&
    value.length === CODE_LENGTH &&
    value.every(isColorId) &&
    new Set(value).size === CODE_LENGTH
  );
}

/** Eindeutige Textform eines Codes, z. B. "01234". */
export function serializeCode(code: Code): string {
  return code.join('');
}

/** Umkehrung von serializeCode; null bei ungültigem Text. */
export function parseCode(text: string): Code | null {
  if (!/^[0-7]{5}$/.test(text)) return null;
  const code: unknown = Array.from(text, Number);
  return isValidCode(code) ? code : null;
}

export function codesEqual(a: Code, b: Code): boolean {
  return a.every((color, position) => color === b[position]);
}

function generateAllCodes(): readonly Code[] {
  const codes: Code[] = [];
  const prefix: number[] = [];
  const extend = (): void => {
    if (prefix.length === CODE_LENGTH) {
      codes.push(Object.freeze([...prefix]) as unknown as Code);
      return;
    }
    for (let color = 0; color < COLOR_COUNT; color++) {
      if (prefix.includes(color)) continue;
      prefix.push(color);
      extend();
      prefix.pop();
    }
  };
  extend();
  return Object.freeze(codes);
}

/** Alle 6.720 zulässigen Codes, aufsteigend nach Farb-IDs sortiert. */
export const ALL_CODES: readonly Code[] = generateAllCodes();

const INDEX_BY_KEY: ReadonlyMap<string, number> = new Map(
  ALL_CODES.map((code, index) => [serializeCode(code), index]),
);

/** Position eines gültigen Codes in ALL_CODES. */
export function indexOfCode(code: Code): number {
  const index = INDEX_BY_KEY.get(serializeCode(code));
  if (index === undefined) throw new RangeError(`Ungültiger Code: ${String(code)}`);
  return index;
}

export function codeAt(index: number): Code {
  const code = ALL_CODES[index];
  if (code === undefined) throw new RangeError(`Ungültiger Code-Index: ${index}`);
  return code;
}
