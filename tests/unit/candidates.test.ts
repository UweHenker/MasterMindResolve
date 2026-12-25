import { describe, expect, it } from 'vitest';
import {
  allCandidates,
  applyFeedback,
  candidatesFromHistory,
  filterCandidates,
} from '../../src/core/candidates.ts';
import { evaluate } from '../../src/core/feedback.ts';
import { ALL_CODES, codeAt, indexOfCode, type Code } from '../../src/core/rules.ts';

const FIRST: Code = [0, 1, 2, 3, 4];

describe('Kandidatenmenge', () => {
  it('startet mit allen Codes', () => {
    expect(allCandidates()).toHaveLength(6720);
  });

  it('schrumpft nur und behält den Geheimcode', () => {
    for (let secret = 0; secret < ALL_CODES.length; secret += 307) {
      let candidates = allCandidates();
      for (const guess of [FIRST, codeAt(1234), codeAt(5000), codeAt(1234)]) {
        const next = filterCandidates(candidates, guess, evaluate(guess, codeAt(secret)));
        const previous = new Set(candidates);
        expect(next.every((candidate) => previous.has(candidate))).toBe(true);
        expect(next).toContain(secret);
        candidates = next;
      }
    }
  });

  it('entspricht genau den Codes mit gleicher Bewertung', () => {
    const feedback = { black: 1, white: 2 };
    const expected = ALL_CODES.filter((code) => {
      const actual = evaluate(FIRST, code);
      return actual.black === 1 && actual.white === 2;
    }).map(indexOfCode);
    expect([...filterCandidates(allCandidates(), FIRST, feedback)]).toEqual(expected);
  });

  it('lässt nach 5/0 nur den Vorschlag übrig', () => {
    const check = applyFeedback(allCandidates(), FIRST, { black: 5, white: 0 });
    expect(check).toEqual({ ok: true, candidates: Uint16Array.of(0) });
  });

  it('unterscheidet ungültige, unmögliche und widersprüchliche Bewertungen', () => {
    const all = allCandidates();
    expect(applyFeedback(all, FIRST, { black: 6, white: 0 })).toEqual({ ok: false, problem: 'malformed' });
    expect(applyFeedback(all, FIRST, { black: 4, white: 1 })).toEqual({ ok: false, problem: 'impossible' });
    // Nach 5/0 für einen Code kann ein anderer nicht auch 5/0 erhalten.
    const solved = candidatesFromHistory([{ guess: FIRST, feedback: { black: 5, white: 0 } }]);
    expect(applyFeedback(solved, codeAt(1), { black: 5, white: 0 })).toEqual({
      ok: false,
      problem: 'contradiction',
    });
  });

  it('erkennt Widersprüche, die erst aus mehreren Zügen folgen', () => {
    // Alle Farben aus 0–4, aber 5, 6 und 7 zusammen mit nur zwei davon: 5/6/7 fehlen
    // im Code, der zweite Vorschlag kann also höchstens zwei Treffer haben.
    const candidates = candidatesFromHistory([{ guess: FIRST, feedback: { black: 0, white: 5 } }]);
    expect(applyFeedback(candidates, [5, 6, 7, 0, 1], { black: 0, white: 3 })).toEqual({
      ok: false,
      problem: 'contradiction',
    });
    expect(applyFeedback(candidates, [5, 6, 7, 0, 1], { black: 0, white: 2 }).ok).toBe(true);
  });
});
