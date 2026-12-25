import { ALL_CODES, CODE_LENGTH, COLOR_COUNT, type Code, type Feedback } from './rules.ts';

/** Bewertet zwei zulässige Codes gegeneinander. Die Funktion ist symmetrisch. */
export function evaluate(a: Code, b: Code): Feedback {
  let black = 0;
  let common = 0;
  a.forEach((color, position) => {
    if (b[position] === color) black++;
    if (b.includes(color)) common++;
  });
  return { black, white: common - black };
}

/** Beide Werte ganzzahlig, nichtnegativ und zusammen höchstens fünf. */
export function isWellFormedFeedback({ black, white }: Feedback): boolean {
  return (
    Number.isInteger(black) &&
    Number.isInteger(white) &&
    black >= 0 &&
    white >= 0 &&
    black + white <= CODE_LENGTH
  );
}

/**
 * Zwei Codes aus je fünf von acht Farben teilen immer mindestens zwei Farben,
 * denn außerhalb eines Codes gibt es nur drei weitere.
 */
export const MIN_COMMON_COLORS = 2 * CODE_LENGTH - COLOR_COUNT;

/** Kann diese Bewertung nach den Spielregeln überhaupt vorkommen? */
export function isPossibleFeedback(feedback: Feedback): boolean {
  if (!isWellFormedFeedback(feedback)) return false;
  const { black, white } = feedback;
  if (black + white < MIN_COMMON_COLORS) return false;
  // Sind vier Positionen und alle Farben richtig, stimmt auch die fünfte.
  return !(black === CODE_LENGTH - 1 && white === 1);
}

export function isSolved(feedback: Feedback): boolean {
  return feedback.black === CODE_LENGTH && feedback.white === 0;
}

// --- Kompakte Variante für die Suche -------------------------------------
// Codes werden als Index in ALL_CODES angesprochen, Bewertungen als eine Zahl.

export const FEEDBACK_ID_COUNT = (CODE_LENGTH + 1) ** 2;

export function feedbackId({ black, white }: Feedback): number {
  return black * (CODE_LENGTH + 1) + white;
}

const DIGITS = Uint8Array.from(ALL_CODES.flat());
const COLOR_MASKS = Uint8Array.from(ALL_CODES, (code) =>
  code.reduce<number>((mask, color) => mask | (1 << color), 0),
);
const BIT_COUNT = Uint8Array.from({ length: 1 << COLOR_COUNT }, (_, mask) => {
  let count = 0;
  for (let rest = mask; rest > 0; rest >>= 1) count += rest & 1;
  return count;
});

/** Wie feedbackId(evaluate(a, b)), aber ohne Objekte und Arrays anzulegen. */
export function feedbackIdByIndex(a: number, b: number): number {
  const p = a * CODE_LENGTH;
  const q = b * CODE_LENGTH;
  let black = 0;
  for (let i = 0; i < CODE_LENGTH; i++) {
    if (DIGITS[p + i] === DIGITS[q + i]) black++;
  }
  const common = BIT_COUNT[COLOR_MASKS[a]! & COLOR_MASKS[b]!]!;
  return black * (CODE_LENGTH + 1) + common - black;
}
