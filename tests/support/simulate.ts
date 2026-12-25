import { evaluate } from '../../src/core/feedback.ts';
import { ALL_CODES, codeAt, indexOfCode, isValidCode, serializeCode, type Code } from '../../src/core/rules.ts';
import type { Strategy } from '../../src/core/strategy.ts';
import { createSession, receiveSuggestion, startRound, submitFeedback } from '../../src/game/session.ts';

// Nur für Tests und Benchmark: Hier ist der Geheimcode bekannt und ersetzt den
// Spieler, der die Vorschläge bewertet. Der Löser selbst sieht ihn nie.

export interface Simulator {
  /** Spielt eine Runde und liefert die Vorschläge bis zur bestätigten Lösung. */
  play(secret: Code): Code[];
  /** Rechenzeit je tatsächlich berechnetem Vorschlag in Millisekunden. */
  readonly computeTimes: number[];
}

const MAX_TURNS = 50;

export function createSimulator(strategy: Strategy): Simulator {
  // Gleicher Verlauf, gleicher Vorschlag: Jede Stellung wird nur einmal berechnet.
  const suggestions = new Map<string, number>();
  const computeTimes: number[] = [];

  const play = (secret: Code): Code[] => {
    const secretIndex = indexOfCode(secret);
    const guesses: Code[] = [];
    const used = new Set<number>();
    let key = '';
    let session = startRound(createSession());

    while (session.phase !== 'solved') {
      if (guesses.length >= MAX_TURNS) throw new Error(`Keine Lösung für ${serializeCode(secret)}`);
      let index = suggestions.get(key);
      if (index === undefined) {
        const start = performance.now();
        index = strategy(session.candidates, used);
        computeTimes.push(performance.now() - start);
        suggestions.set(key, index);
      }
      const guess = codeAt(index);
      if (!isValidCode(guess)) throw new Error(`Ungültiger Vorschlag: ${String(guess)}`);
      if (used.has(index)) throw new Error(`Wiederholter Vorschlag: ${serializeCode(guess)}`);
      used.add(index);
      guesses.push(guess);

      const before = session.candidates.length;
      const feedback = evaluate(guess, secret);
      const result = submitFeedback(
        receiveSuggestion(session, session.requestId, guess),
        guesses.length,
        feedback,
      );
      if (!result.ok) throw new Error(`Korrekte Bewertung abgelehnt: ${result.reason}`);
      session = result.session;
      if (!session.candidates.includes(secretIndex)) throw new Error('Geheimcode ausgeschlossen.');
      if (before > 1 && session.candidates.length >= before) throw new Error('Kein Fortschritt.');
      key += `${feedback.black}${feedback.white}`;
    }
    const last = guesses.at(-1);
    if (last === undefined || indexOfCode(last) !== secretIndex) throw new Error('Falsche Lösung.');
    return guesses;
  };
  return { play, computeTimes };
}

export interface Summary {
  readonly solved: number;
  readonly mean: number;
  readonly median: number;
  readonly max: number;
  readonly histogram: ReadonlyMap<number, number>;
}

export function summarize(turnCounts: readonly number[]): Summary {
  const sorted = turnCounts.toSorted((a, b) => a - b);
  const middle = sorted.length / 2;
  const histogram = new Map<number, number>();
  for (const turns of sorted) histogram.set(turns, (histogram.get(turns) ?? 0) + 1);
  return {
    solved: sorted.length,
    mean: sorted.reduce((sum, turns) => sum + turns, 0) / sorted.length,
    median: (sorted[Math.ceil(middle) - 1]! + sorted[Math.floor(middle)]!) / 2,
    max: sorted.at(-1)!,
    histogram,
  };
}

export function solveAll(strategy: Strategy): { summary: Summary; computeTimes: number[] } {
  const simulator = createSimulator(strategy);
  const summary = summarize(ALL_CODES.map((secret) => simulator.play(secret).length));
  return { summary, computeTimes: simulator.computeTimes };
}
