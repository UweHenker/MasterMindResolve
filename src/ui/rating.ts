import { applyFeedback, type CandidateSet } from '../core/candidates.ts';
import { CODE_LENGTH, type Code, type Feedback } from '../core/rules.ts';
import type { Rejection } from '../game/session.ts';
import { h } from './dom.ts';

const REJECTION_TEXT: Record<Rejection, string> = {
  malformed:
    'Schwarz und Weiß ergeben zusammen höchstens 5, denn jede Position zählt nur einmal. Zähle noch einmal nach.',
  impossible: '',
  contradiction:
    'Diese Bewertung passt zu keinem Code, der nach den früheren Bewertungen noch möglich ist. Zähle noch einmal nach oder ändere einen früheren Zug im Verlauf.',
  stale: 'Dieser Vorschlag ist nicht mehr aktuell. Bewerte den angezeigten Vorschlag.',
  unchanged: 'Das ist die bisherige Bewertung. Ändere sie oder brich ab.',
};

export function rejectionText(reason: Rejection, { black, white }: Feedback): string {
  if (reason !== 'impossible') return REJECTION_TEXT[reason];
  return black === 4 && white === 1
    ? '4 Schwarz und 1 Weiß gibt es nicht: Stimmen vier Positionen, kann die fünfte Farbe nicht versetzt sein. Zähle noch einmal nach.'
    : 'Zwei Codes aus fünf von acht Farben haben immer mindestens zwei Farben gemeinsam. Schwarz und Weiß ergeben also zusammen mindestens 2. Zähle noch einmal nach.';
}

export const formatNumber = (value: number): string => value.toLocaleString('de-DE');

export const formatCodes = (count: number): string =>
  count === 1 ? '1 möglicher Code' : `${formatNumber(count)} mögliche Codes`;

export interface RatingOptions {
  readonly guess: Code;
  readonly candidates: CandidateSet;
  readonly submitLabel: string;
  readonly initial?: Feedback;
  /** Liefert null bei Erfolg, sonst den Ablehnungsgrund. */
  readonly onSubmit: (feedback: Feedback) => Rejection | null;
  readonly extraButton?: HTMLElement;
}

let nextFormId = 0;

/** Formular für Schwarz und Weiß mit sofortiger Prüfung vor dem Bestätigen. */
export function ratingForm(options: RatingOptions): HTMLFormElement {
  const id = `bewertung-${++nextFormId}`;

  const scale = (key: 'black' | 'white', title: string, hint: string): HTMLFieldSetElement =>
    h(
      'fieldset',
      { class: 'scale' },
      h('legend', {}, h('span', { class: `stone stone-${key}`, 'aria-hidden': 'true' }), title),
      h('p', { class: 'hint', id: `${id}-${key}` }, hint),
      h(
        'div',
        { class: 'scale-options' },
        ...Array.from({ length: CODE_LENGTH + 1 }, (_, value) =>
          h(
            'label',
            {},
            h('input', {
              type: 'radio',
              name: key,
              value,
              'aria-describedby': `${id}-${key}`,
              checked: options.initial?.[key] === value,
            }),
            h('span', {}, String(value)),
          ),
        ),
      ),
    );

  const message = h('p', { class: 'message', role: 'status' });
  const showMessage = (text: string, isError: boolean): void => {
    message.textContent = text;
    message.classList.toggle('is-error', isError);
  };

  const read = (): Feedback | null => {
    const data = new FormData(form);
    const black = data.get('black');
    const white = data.get('white');
    return black === null || white === null ? null : { black: Number(black), white: Number(white) };
  };

  const preview = (): void => {
    const feedback = read();
    if (feedback === null) return showMessage('', false);
    const check = applyFeedback(options.candidates, options.guess, feedback);
    if (!check.ok) showMessage(rejectionText(check.problem, feedback), true);
    else if (feedback.black === CODE_LENGTH) showMessage('Code gefunden. Bestätige zum Abschließen.', false);
    else showMessage(`Danach bleiben ${formatCodes(check.candidates.length)}.`, false);
  };

  const submit = (event: Event): void => {
    event.preventDefault();
    const feedback = read();
    if (feedback === null) {
      return showMessage('Wähle je eine Zahl für Schwarz und für Weiß.', true);
    }
    const rejection = options.onSubmit(feedback);
    if (rejection !== null) showMessage(rejectionText(rejection, feedback), true);
  };

  const form = h(
    'form',
    { class: 'rating', change: preview, submit },
    scale('black', 'Schwarz', 'Richtige Farbe an richtiger Position'),
    scale('white', 'Weiß', 'Richtige Farbe an falscher Position'),
    message,
    h(
      'div',
      { class: 'actions' },
      h('button', { type: 'submit', class: 'primary' }, options.submitLabel),
      options.extraButton ?? null,
    ),
  );
  return form;
}
