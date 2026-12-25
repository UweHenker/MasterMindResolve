import { describe, expect, it } from 'vitest';
import { filterCandidates, allCandidates, candidatesFromHistory } from '../../src/core/candidates.ts';
import { evaluate, feedbackIdByIndex } from '../../src/core/feedback.ts';
import { ALL_CODES, codeAt, indexOfCode, isValidCode, serializeCode } from '../../src/core/rules.ts';
import { firstCandidateStrategy, minimaxStrategy, suggestGuess } from '../../src/core/strategy.ts';
import { createSimulator, summarize } from '../support/simulate.ts';

const largestGroup = (guess: number, candidates: Uint16Array): number => {
  const groups = new Map<number, number>();
  for (const candidate of candidates) {
    const id = feedbackIdByIndex(guess, candidate);
    groups.set(id, (groups.get(id) ?? 0) + 1);
  }
  return Math.max(...groups.values());
};

describe('Minimax-Strategie', () => {
  it('beginnt mit dem kleinsten Code', () => {
    expect(suggestGuess([])).toEqual([0, 1, 2, 3, 4]);
  });

  it('hat beim ersten Zug keine bessere Wahl (Symmetrie)', () => {
    const all = allCandidates();
    const reference = largestGroup(0, all);
    for (let guess = 0; guess < ALL_CODES.length; guess += 211) {
      expect(largestGroup(guess, all)).toBe(reference);
    }
  });

  it('minimiert tatsächlich die größte Gruppe', () => {
    const history = [
      { guess: codeAt(0), feedback: { black: 1, white: 2 } },
      { guess: codeAt(1500), feedback: evaluate(codeAt(1500), [0, 5, 1, 6, 2]) },
    ];
    // Gegenprobe ohne Abkürzungen über alle 6.720 Vorschläge.
    const candidates = candidatesFromHistory(history);
    expect(candidates.length).toBeGreaterThan(2);
    const best = Math.min(...ALL_CODES.map((_, guess) => largestGroup(guess, candidates)));
    expect(largestGroup(indexOfCode(suggestGuess(history)), candidates)).toBe(best);
  });

  it('nutzt auch Vorschläge außerhalb der Restmenge, wenn sie mehr verraten', () => {
    const simulator = createSimulator(minimaxStrategy);
    const outside = ALL_CODES.filter((_, i) => i % 997 === 0).some((secret) => {
      let candidates = allCandidates();
      return simulator.play(secret).some((guess) => {
        const isOutside = !candidates.includes(indexOfCode(guess));
        candidates = filterCandidates(candidates, guess, evaluate(guess, secret));
        return isOutside;
      });
    });
    expect(outside).toBe(true);
  });

  it('schlägt bei einem Restkandidaten genau diesen vor', () => {
    expect(minimaxStrategy(Uint16Array.of(4711), new Set([0]))).toBe(4711);
  });

  it('wiederholt keinen bewerteten Vorschlag', () => {
    const candidates = Uint16Array.of(3, 9, 27, 81, 243);
    const first = minimaxStrategy(candidates, new Set());
    expect(minimaxStrategy(candidates, new Set([first]))).not.toBe(first);
  });

  it('meldet eine leere Menge, statt einen Code zu erfinden', () => {
    expect(() => minimaxStrategy(new Uint16Array(), new Set())).toThrow(RangeError);
    expect(() => firstCandidateStrategy(new Uint16Array(), new Set())).toThrow(RangeError);
  });

  it('ist reproduzierbar und liefert gültige Codes', () => {
    const history = [{ guess: codeAt(0), feedback: { black: 0, white: 3 } }];
    const suggestion = suggestGuess(history);
    expect(isValidCode(suggestion)).toBe(true);
    expect(serializeCode(suggestGuess(history))).toBe(serializeCode(suggestion));
  });
});

describe('Simulation (Stichprobe; alle Codes: npm run benchmark)', () => {
  const sample = ALL_CODES.filter((_, index) => index % 331 === 0);
  it.each([
    ['Minimax', minimaxStrategy],
    ['Erster Restkandidat', firstCandidateStrategy],
  ])('%s löst jeden Code der Stichprobe', (_, strategy) => {
    const simulator = createSimulator(strategy);
    for (const secret of sample) expect(simulator.play(secret).at(-1)).toEqual(secret);
  }, 20_000);

  it('fasst Zugzahlen richtig zusammen', () => {
    expect(summarize([3, 1, 2, 2])).toMatchObject({ solved: 4, mean: 2, median: 2, max: 3 });
    expect(summarize([5, 1, 3]).median).toBe(3);
    expect(summarize([1, 2, 3, 4]).median).toBe(2.5);
  });
});
