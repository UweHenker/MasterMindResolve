import { describe, expect, it } from 'vitest';
import { candidatesFromHistory } from '../../src/core/candidates.ts';
import { evaluate, feedbackId, isPossibleFeedback } from '../../src/core/feedback.ts';
import { codeAt, type Code, type Feedback } from '../../src/core/rules.ts';
import { suggestGuess } from '../../src/core/strategy.ts';
import {
  candidatesBeforeTurn,
  correctFeedback,
  createSession,
  failSuggestion,
  receiveSuggestion,
  retrySuggestion,
  returnToStart,
  startRound,
  submitFeedback,
  type Session,
  type SessionResult,
} from '../../src/game/session.ts';

const SECRET: Code = [6, 2, 0, 7, 3];

const unwrap = (result: SessionResult): Session => {
  if (!result.ok) throw new Error(result.reason);
  return result.session;
};
// Viele Tests durchlaufen dieselben Stellungen; jede wird nur einmal berechnet.
const known = new Map<string, Code>();
const suggest = (session: Session): Session => {
  const key = JSON.stringify(session.history);
  const guess = known.get(key) ?? suggestGuess(session.history);
  known.set(key, guess);
  return receiveSuggestion(session, session.requestId, guess);
};
const begin = (): Session => suggest(startRound(createSession()));
const rate = (session: Session, feedback?: Feedback): Session =>
  unwrap(
    submitFeedback(
      session,
      session.history.length + 1,
      feedback ?? evaluate(session.suggestion!, SECRET),
    ),
  );
const playTurns = (count: number): Session => {
  let session = begin();
  for (let i = 0; i < count; i++) session = suggest(rate(session));
  return session;
};

describe('Rundenablauf', () => {
  it('durchläuft bereit, Berechnung und Bewertung', () => {
    expect(createSession().phase).toBe('ready');
    const started = startRound(createSession());
    expect(started.phase).toBe('computing');
    expect(started.candidates).toHaveLength(6720);
    const awaiting = suggest(started);
    expect(awaiting.phase).toBe('awaiting-feedback');
    const rated = rate(awaiting);
    expect(rated.phase).toBe('computing');
    expect(rated.suggestion).toBeNull();
    expect(rated.history).toHaveLength(1);
    expect(rated.history[0]!.remaining).toBe(rated.candidates.length);
  });

  it('endet mit 5/0 und nimmt danach nichts mehr an', () => {
    let session = begin();
    while (session.phase !== 'solved') {
      session = rate(session);
      if (session.phase === 'computing') session = suggest(session);
    }
    expect(session.history.at(-1)!.guess).toEqual(SECRET);
    expect(submitFeedback(session, session.history.length + 1, { black: 5, white: 0 })).toEqual({
      ok: false,
      reason: 'stale',
    });
    expect(receiveSuggestion(session, session.requestId, SECRET)).toBe(session);
  });

  it('gilt mit einem Restkandidaten noch nicht als gelöst', () => {
    let session = begin();
    while (session.candidates.length > 1) session = suggest(rate(session));
    expect(session.phase).toBe('awaiting-feedback');
    expect(session.suggestion).toEqual(SECRET);
    expect(rate(session).phase).toBe('solved');
  });

  it('ignoriert doppelte Bestätigungen und veraltete Antworten', () => {
    const awaiting = begin();
    const feedback = evaluate(awaiting.suggestion!, SECRET);
    const rated = unwrap(submitFeedback(awaiting, 1, feedback));
    expect(submitFeedback(rated, 1, feedback)).toEqual({ ok: false, reason: 'stale' });
    expect(submitFeedback(suggest(rated), 1, feedback)).toEqual({ ok: false, reason: 'stale' });

    const restarted = startRound(rated);
    expect(receiveSuggestion(restarted, rated.requestId, SECRET)).toBe(restarted);
    expect(failSuggestion(restarted, rated.requestId)).toBe(restarted);
  });

  it('setzt beim Neustart alles zurück', () => {
    const restarted = startRound(playTurns(2));
    expect(restarted).toMatchObject({ phase: 'computing', history: [], suggestion: null });
    expect(restarted.candidates).toHaveLength(6720);
  });

  it('kehrt zur Startansicht zurück und verwirft offene Berechnungen', () => {
    const computing = rate(begin());
    const ready = returnToStart(computing);
    expect(ready).toMatchObject({ phase: 'ready', history: [], suggestion: null });
    expect(receiveSuggestion(startRound(ready), computing.requestId, SECRET).suggestion).toBeNull();
  });

  it('kann nach einem Rechenfehler ohne Verlust weitermachen', () => {
    const computing = rate(begin());
    const failed = failSuggestion(computing, computing.requestId);
    expect(failed.phase).toBe('error');
    const retried = retrySuggestion(failed);
    expect(retried).toMatchObject({ phase: 'computing', history: computing.history });
    expect(suggest(retried).phase).toBe('awaiting-feedback');
    const invalid = [0, 0, 0, 0, 0] as Code;
    expect(receiveSuggestion(computing, computing.requestId, invalid).phase).toBe('error');
  });
});

describe('Bewertungen und Korrekturen', () => {
  it('lehnt ungültige Bewertungen ab', () => {
    const session = begin();
    expect(submitFeedback(session, 1, { black: 3, white: 3 })).toEqual({ ok: false, reason: 'malformed' });
    expect(submitFeedback(session, 1, { black: 4, white: 1 })).toEqual({ ok: false, reason: 'impossible' });
    const late = playTurns(3);
    expect(submitFeedback(late, 4, { black: 0, white: 2 })).toEqual({ ok: false, reason: 'contradiction' });
  });

  it('verwirft nach einer Korrektur spätere Züge und rechnet vollständig neu', () => {
    const session = playTurns(3);
    const corrected = unwrap(correctFeedback(session, 2, { black: 1, white: 3 }));
    expect(corrected.phase).toBe('computing');
    expect(corrected.suggestion).toBeNull();
    expect(corrected.history).toHaveLength(2);
    expect(corrected.history[0]).toEqual(session.history[0]);
    expect(corrected.history[1]!.feedback).toEqual({ black: 1, white: 3 });
    expect(corrected.candidates).toEqual(candidatesFromHistory(corrected.history));
    expect(session.history).toHaveLength(3);
  });

  it('findet nach einem korrigierten Fehler die richtige Lösung', () => {
    const honest = evaluate(begin().suggestion!, SECRET);
    let session = suggest(rate(begin(), { black: honest.black + 1, white: honest.white - 1 }));
    session = suggest(unwrap(correctFeedback(session, 1, honest)));
    while (session.phase !== 'solved') {
      session = rate(session);
      if (session.phase === 'computing') session = suggest(session);
    }
    expect(session.history.at(-1)!.guess).toEqual(SECRET);
  });

  it('weist unmögliche, widersprüchliche und wirkungslose Korrekturen zurück', () => {
    const session = playTurns(3);
    const { feedback } = session.history[1]!;
    expect(correctFeedback(session, 2, { ...feedback })).toEqual({ ok: false, reason: 'unchanged' });
    expect(correctFeedback(session, 2, { black: 4, white: 1 })).toEqual({ ok: false, reason: 'impossible' });
    expect(correctFeedback(session, 9, { black: 0, white: 2 })).toEqual({ ok: false, reason: 'stale' });
  });

  it('weist eine Korrektur zurück, die früheren Zügen widerspricht', () => {
    const session = playTurns(4);
    const turn = session.history[3]!;
    const occurring = new Set(
      [...candidatesBeforeTurn(session, 4)].map((c) => feedbackId(evaluate(turn.guess, codeAt(c)))),
    );
    const impossibleNow = [0, 1, 2, 3, 4, 5]
      .flatMap((black) => [0, 1, 2, 3, 4, 5].map((white) => ({ black, white })))
      .filter((f) => isPossibleFeedback(f) && !occurring.has(feedbackId(f)));
    expect(impossibleNow.length).toBeGreaterThan(0);
    for (const feedback of impossibleNow) {
      expect(correctFeedback(session, 4, feedback)).toEqual({ ok: false, reason: 'contradiction' });
    }
  });

  it('nimmt auch eine irrtümliche Lösung zurück', () => {
    const solved = rate(begin(), { black: 5, white: 0 });
    expect(solved.phase).toBe('solved');
    const corrected = unwrap(correctFeedback(solved, 1, { black: 1, white: 2 }));
    expect(corrected.phase).toBe('computing');
    expect(corrected.requestId).toBeGreaterThan(solved.requestId);
  });
});
