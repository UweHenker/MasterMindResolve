import { candidatesFromHistory, type CandidateSet, type RatedGuess } from './candidates.ts';
import { FEEDBACK_ID_COUNT, feedbackIdByIndex } from './feedback.ts';
import { ALL_CODES, codeAt, indexOfCode, type Code } from './rules.ts';

/** Wählt aus Kandidatenmenge und bereits bewerteten Vorschlägen den nächsten Zug. */
export type Strategy = (candidates: CandidateSet, used: ReadonlySet<number>) => number;

/**
 * Minimax über einen Zug: Jeder zulässige Code (auch außerhalb der Restmenge)
 * teilt die Kandidaten nach möglicher Bewertung in Gruppen auf. Gewählt wird,
 * in dieser Reihenfolge,
 *   1. die kleinste größte Gruppe,
 *   2. die kleinste erwartete Restmenge (Summe der Gruppenquadrate),
 *   3. ein Code, der selbst noch Kandidat ist,
 *   4. der kleinste Index, also die kleinste Folge von Farb-IDs.
 */
export const minimaxStrategy: Strategy = (candidates, used) => {
  const count = candidates.length;
  const first = candidates[0];
  if (first === undefined) throw new RangeError('Keine Kandidaten übrig.');
  // Ein oder zwei Kandidaten: direkt raten ist nicht zu verbessern.
  if (count <= 2) return first;
  // Umbenennen der Farben und Vertauschen der Positionen führt jeden
  // Erstvorschlag in jeden anderen über, daher genügt der erste Code.
  if (count === ALL_CODES.length) return first;

  const candidateSet = new Set(candidates);
  const groups = new Uint16Array(FEEDBACK_ID_COUNT);
  let best = -1;
  let bestLargest = Infinity;
  let bestSquares = Infinity;
  let bestIsCandidate = false;

  search: for (let guess = 0; guess < ALL_CODES.length; guess++) {
    if (used.has(guess)) continue;
    groups.fill(0);
    let largest = 0;
    for (let i = 0; i < count; i++) {
      const size = ++groups[feedbackIdByIndex(guess, candidates[i]!)]!;
      if (size > largest) {
        largest = size;
        if (largest > bestLargest) continue search;
      }
    }
    let squares = 0;
    for (const size of groups) squares += size * size;
    const isCandidate = candidateSet.has(guess);
    const better =
      largest < bestLargest ||
      squares < bestSquares ||
      (squares === bestSquares && isCandidate && !bestIsCandidate);
    if (better) {
      best = guess;
      bestLargest = largest;
      bestSquares = squares;
      bestIsCandidate = isCandidate;
    }
  }
  return best;
};

/** Vergleichsstrategie für den Benchmark: immer der erste Restkandidat. */
export const firstCandidateStrategy: Strategy = (candidates) => {
  const first = candidates[0];
  if (first === undefined) throw new RangeError('Keine Kandidaten übrig.');
  return first;
};

/** Nächster Vorschlag allein aus dem Verlauf; gleicher Verlauf, gleicher Vorschlag. */
export function suggestGuess(
  history: readonly RatedGuess[],
  strategy: Strategy = minimaxStrategy,
): Code {
  const used = new Set(history.map(({ guess }) => indexOfCode(guess)));
  return codeAt(strategy(candidatesFromHistory(history), used));
}
