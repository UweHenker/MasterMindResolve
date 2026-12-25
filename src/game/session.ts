import {
  allCandidates,
  applyFeedback,
  candidatesFromHistory,
  type CandidateSet,
  type FeedbackProblem,
  type RatedGuess,
} from '../core/candidates.ts';
import { isSolved } from '../core/feedback.ts';
import { isValidCode, type Code, type Feedback } from '../core/rules.ts';

export type Phase = 'ready' | 'computing' | 'awaiting-feedback' | 'solved' | 'error';

export interface Turn extends RatedGuess {
  /** Zahl der Kandidaten nach dieser Bewertung. */
  readonly remaining: number;
}

/**
 * Unveränderlicher Spielzustand. Der geheime Code kommt hier bewusst nicht vor:
 * Das Programm kennt nur seine Vorschläge und deren Bewertungen.
 */
export interface Session {
  readonly phase: Phase;
  readonly history: readonly Turn[];
  readonly candidates: CandidateSet;
  /** Angezeigter, noch unbewerteter Vorschlag; nur in 'awaiting-feedback'. */
  readonly suggestion: Code | null;
  /** Kennung der letzten Berechnung; veraltete Antworten werden daran erkannt. */
  readonly requestId: number;
}

export type Rejection =
  | FeedbackProblem
  /** Bewertung gehört nicht zum angezeigten Vorschlag, z. B. nach Doppelklick. */
  | 'stale'
  /** Korrektur entspricht der bisherigen Bewertung. */
  | 'unchanged';

export type SessionResult =
  | { readonly ok: true; readonly session: Session }
  | { readonly ok: false; readonly reason: Rejection };

export function createSession(): Session {
  return {
    phase: 'ready',
    history: [],
    candidates: allCandidates(),
    suggestion: null,
    requestId: 0,
  };
}

/** Beginnt eine neue Runde, auch als Neustart einer laufenden. */
export function startRound(session: Session): Session {
  return { ...createSession(), phase: 'computing', requestId: session.requestId + 1 };
}

/** Kehrt zur Startansicht zurück; laufende Berechnungen werden damit ungültig. */
export function returnToStart(session: Session): Session {
  return { ...createSession(), requestId: session.requestId + 1 };
}

/** Übernimmt einen berechneten Vorschlag; veraltete Antworten bleiben wirkungslos. */
export function receiveSuggestion(session: Session, requestId: number, guess: Code): Session {
  if (session.phase !== 'computing' || requestId !== session.requestId) return session;
  if (!isValidCode(guess)) return { ...session, phase: 'error' };
  return { ...session, phase: 'awaiting-feedback', suggestion: guess };
}

export function failSuggestion(session: Session, requestId: number): Session {
  if (session.phase !== 'computing' || requestId !== session.requestId) return session;
  return { ...session, phase: 'error' };
}

/** Wiederholt eine fehlgeschlagene Berechnung mit unverändertem Verlauf. */
export function retrySuggestion(session: Session): Session {
  if (session.phase !== 'error') return session;
  return { ...session, phase: 'computing', requestId: session.requestId + 1 };
}

function appendTurn(
  session: Session,
  earlier: readonly Turn[],
  before: CandidateSet,
  guess: Code,
  feedback: Feedback,
): SessionResult {
  const check = applyFeedback(before, guess, feedback);
  if (!check.ok) return { ok: false, reason: check.problem };
  const turn: Turn = {
    guess,
    feedback: { black: feedback.black, white: feedback.white },
    remaining: check.candidates.length,
  };
  const solved = isSolved(feedback);
  return {
    ok: true,
    session: {
      phase: solved ? 'solved' : 'computing',
      history: [...earlier, turn],
      candidates: check.candidates,
      suggestion: null,
      requestId: solved ? session.requestId : session.requestId + 1,
    },
  };
}

/**
 * Bestätigt die Bewertung des angezeigten Vorschlags. turnNumber (ab 1) bindet
 * die Eingabe an den Zug, für den sie gemacht wurde.
 */
export function submitFeedback(
  session: Session,
  turnNumber: number,
  feedback: Feedback,
): SessionResult {
  if (
    session.phase !== 'awaiting-feedback' ||
    session.suggestion === null ||
    turnNumber !== session.history.length + 1
  ) {
    return { ok: false, reason: 'stale' };
  }
  return appendTurn(session, session.history, session.candidates, session.suggestion, feedback);
}

/** Kandidaten vor dem angegebenen Zug (ab 1), neu aus dem Verlauf berechnet. */
export function candidatesBeforeTurn(session: Session, turnNumber: number): CandidateSet {
  return candidatesFromHistory(session.history.slice(0, turnNumber - 1));
}

/**
 * Ersetzt die Bewertung eines früheren Zuges. Spätere Züge und der offene
 * Vorschlag beruhen auf der alten Bewertung und entfallen. Wird die Korrektur
 * abgelehnt, bleibt die Sitzung unverändert.
 */
export function correctFeedback(
  session: Session,
  turnNumber: number,
  feedback: Feedback,
): SessionResult {
  const turn = session.history[turnNumber - 1];
  if (turn === undefined) return { ok: false, reason: 'stale' };
  if (turn.feedback.black === feedback.black && turn.feedback.white === feedback.white) {
    return { ok: false, reason: 'unchanged' };
  }
  return appendTurn(
    session,
    session.history.slice(0, turnNumber - 1),
    candidatesBeforeTurn(session, turnNumber),
    turn.guess,
    feedback,
  );
}
