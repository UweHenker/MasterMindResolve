import { describe, expect, it } from 'vitest';
import {
  evaluate,
  feedbackId,
  feedbackIdByIndex,
  isPossibleFeedback,
  isWellFormedFeedback,
} from '../../src/core/feedback.ts';
import { ALL_CODES, type Code } from '../../src/core/rules.ts';

const [A, B, C, D, E, F, G, H] = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const SECRET: Code = [A, B, C, D, E];

describe('Bewertung', () => {
  it.each<[string, Code, number, number]>([
    ['identisch', [A, B, C, D, E], 5, 0],
    ['zwei vertauscht, Rest fremd', [B, A, F, G, H], 0, 2],
    ['eine richtig, eine versetzt', [A, C, F, G, H], 1, 1],
    ['zwei am Ende', [F, G, H, A, B], 0, 2],
    ['alle versetzt', [B, C, D, E, A], 0, 5],
    ['zwei getauscht', [B, A, C, D, E], 3, 2],
    ['eine ersetzt', [A, B, C, D, F], 4, 0],
  ])('%s', (_, guess, black, white) => {
    expect(evaluate(SECRET, guess)).toEqual({ black, white });
  });

  it('ist symmetrisch, und die kompakte Variante stimmt überein', () => {
    for (let a = 0; a < ALL_CODES.length; a += 41) {
      for (let b = 0; b < ALL_CODES.length; b += 13) {
        const feedback = evaluate(ALL_CODES[a]!, ALL_CODES[b]!);
        if (
          feedbackId(feedback) !== feedbackId(evaluate(ALL_CODES[b]!, ALL_CODES[a]!)) ||
          feedbackId(feedback) !== feedbackIdByIndex(a, b)
        ) {
          expect.fail(`Abweichung bei ${a} und ${b}`);
        }
      }
    }
  });
});

describe('Prüfung externer Bewertungen', () => {
  it.each([
    [-1, 3],
    [3, -1],
    [6, 0],
    [3, 3],
    [1.5, 1],
    [NaN, 2],
  ])('lehnt formal ungültige Werte ab: %d/%d', (black, white) => {
    expect(isWellFormedFeedback({ black, white })).toBe(false);
    expect(isPossibleFeedback({ black, white })).toBe(false);
  });

  it('erklärt genau die Bewertungen für möglich, die wirklich vorkommen', () => {
    // Aus Symmetriegründen genügt ein fester Vergleichscode.
    const occurring = new Set(ALL_CODES.map((code) => feedbackId(evaluate(SECRET, code))));
    for (let black = 0; black <= 5; black++) {
      for (let white = 0; white <= 5; white++) {
        const feedback = { black, white };
        const expected = black + white <= 5 && occurring.has(feedbackId(feedback));
        expect(isPossibleFeedback(feedback), `${black}/${white}`).toBe(expected);
      }
    }
    expect(isPossibleFeedback({ black: 4, white: 1 })).toBe(false);
    expect(isPossibleFeedback({ black: 0, white: 0 })).toBe(false);
  });
});
