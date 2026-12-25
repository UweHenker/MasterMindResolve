import {
  feedbackId,
  feedbackIdByIndex,
  isPossibleFeedback,
  isWellFormedFeedback,
} from './feedback.ts';
import { ALL_CODES, indexOfCode, type Code, type Feedback } from './rules.ts';

/** Noch mögliche Codes als aufsteigende Indizes in ALL_CODES. */
export type CandidateSet = Uint16Array;

export interface RatedGuess {
  readonly guess: Code;
  readonly feedback: Feedback;
}

export type FeedbackProblem =
  /** Keine ganzen Zahlen von 0 bis 5 oder Summe größer als 5. */
  | 'malformed'
  /** Nach den Regeln bei keinem Codepaar möglich, z. B. 4/1. */
  | 'impossible'
  /** Für sich möglich, aber mit den bisherigen Bewertungen unvereinbar. */
  | 'contradiction';

export type FeedbackCheck =
  | { readonly ok: true; readonly candidates: CandidateSet }
  | { readonly ok: false; readonly problem: FeedbackProblem };

export function allCandidates(): CandidateSet {
  return Uint16Array.from(ALL_CODES, (_, index) => index);
}

/** Behält genau die Kandidaten, die zu dieser Bewertung geführt hätten. */
export function filterCandidates(
  candidates: CandidateSet,
  guess: Code,
  feedback: Feedback,
): CandidateSet {
  const guessIndex = indexOfCode(guess);
  const expected = feedbackId(feedback);
  return candidates.filter((candidate) => feedbackIdByIndex(guessIndex, candidate) === expected);
}

/** Prüft eine Bewertung vollständig und liefert im Erfolgsfall die neue Menge. */
export function applyFeedback(
  candidates: CandidateSet,
  guess: Code,
  feedback: Feedback,
): FeedbackCheck {
  if (!isWellFormedFeedback(feedback)) return { ok: false, problem: 'malformed' };
  if (!isPossibleFeedback(feedback)) return { ok: false, problem: 'impossible' };
  const remaining = filterCandidates(candidates, guess, feedback);
  if (remaining.length === 0) return { ok: false, problem: 'contradiction' };
  return { ok: true, candidates: remaining };
}

/** Berechnet die Kandidatenmenge allein aus dem Verlauf. */
export function candidatesFromHistory(history: readonly RatedGuess[]): CandidateSet {
  return history.reduce(
    (candidates, { guess, feedback }) => filterCandidates(candidates, guess, feedback),
    allCandidates(),
  );
}
