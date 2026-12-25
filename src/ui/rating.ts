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

type Stone = 'black' | 'white';

/** Bewertungsstein: klein und rund, im Unterschied zu den eckigen Farbsteinen. */
export function stone(key: Stone): HTMLElement {
  return h('span', { class: `stone stone-${key}`, 'aria-hidden': 'true' });
}

let nextFormId = 0;

/** Formular für Schwarz und Weiß mit sofortiger Prüfung vor dem Bestätigen. */
export function ratingForm(options: RatingOptions): HTMLFormElement {
  const id = `bewertung-${++nextFormId}`;

  const values = { black: options.initial?.black ?? 0, white: options.initial?.white ?? 0 };
  // Ohne Vorgabe zählt erst eine Eingabe als Bewertung.
  let touched = false;

  const message = h('p', { class: 'message', role: 'status' });
  const showMessage = (text: string, isError = false): void => {
    message.textContent = text;
    message.classList.toggle('is-error', isError);
  };

  const preview = (): void => {
    if (values.black + values.white < 2) {
      // Zwischenstand beim Hochzählen, daher noch kein Fehler.
      return showMessage('Schwarz und Weiß ergeben zusammen immer mindestens 2.');
    }
    const check = applyFeedback(options.candidates, options.guess, values);
    if (!check.ok) showMessage(rejectionText(check.problem, values), true);
    else if (values.black === CODE_LENGTH) showMessage('Code gefunden. Bestätige zum Abschließen.');
    else showMessage(`Danach bleiben ${formatCodes(check.candidates.length)}.`);
  };

  const counter = (key: Stone, title: string, hint: string): { element: HTMLElement; refresh: () => void } => {
    const other: Stone = key === 'black' ? 'white' : 'black';
    const set = (value: number): void => {
      touched = true;
      if (value < 0) return;
      if (value + values[other] > CODE_LENGTH) {
        return showMessage('Schwarz und Weiß ergeben zusammen höchstens 5. Verringere zuerst die andere Zahl.', true);
      }
      values[key] = value;
      counters.forEach(({ refresh }) => refresh());
      preview();
    };
    const stepButton = (step: 1 | -1): HTMLButtonElement =>
      h(
        'button',
        {
          type: 'button',
          class: 'step',
          'aria-label': `${title} ${step > 0 ? 'erhöhen' : 'verringern'}`,
          click: () => set(values[key] + step),
        },
        step > 0 ? '+' : '−',
      );
    const less = stepButton(-1);
    const more = stepButton(1);
    const value = h('span', {
      class: 'value',
      role: 'spinbutton',
      tabindex: 0,
      'aria-label': title,
      'aria-describedby': `${id}-${key}`,
      'aria-valuemin': 0,
      keydown: (event) => {
        const { key: pressed, ctrlKey, metaKey, altKey } = event as KeyboardEvent;
        if (ctrlKey || metaKey || altKey) return;
        const targets: Record<string, number> = {
          ArrowUp: values[key] + 1,
          ArrowRight: values[key] + 1,
          ArrowDown: values[key] - 1,
          ArrowLeft: values[key] - 1,
          Home: 0,
          End: CODE_LENGTH - values[other],
        };
        const target = /^[0-5]$/.test(pressed) ? Number(pressed) : targets[pressed];
        if (target !== undefined) set(target);
        else if (pressed === 'Enter') form.requestSubmit();
        else return;
        event.preventDefault();
      },
    });
    const pegs = h('span', { class: 'pegs', 'aria-hidden': 'true' });
    return {
      element: h(
        'fieldset',
        { class: 'counter', 'data-stone': key },
        h('legend', {}, title),
        h('p', { class: 'hint', id: `${id}-${key}` }, hint),
        h('div', { class: 'stepper' }, less, value, more),
        pegs,
      ),
      refresh() {
        const current = values[key];
        const max = CODE_LENGTH - values[other];
        value.textContent = String(current);
        value.setAttribute('aria-valuenow', String(current));
        value.setAttribute('aria-valuemax', String(max));
        // aria-disabled statt disabled: Der Fokus bleibt auf der Schaltfläche.
        less.setAttribute('aria-disabled', String(current === 0));
        more.setAttribute('aria-disabled', String(current === max));
        pegs.replaceChildren(
          ...Array.from({ length: CODE_LENGTH }, (_, index) => (index < current ? stone(key) : h('span', { class: 'stone' }))),
        );
      },
    };
  };

  const counters = [
    counter('black', 'Schwarze Steine', 'Richtige Farbe, richtige Position'),
    counter('white', 'Weiße Steine', 'Richtige Farbe, falsche Position'),
  ];

  const submit = (event: Event): void => {
    event.preventDefault();
    if (!touched && options.initial === undefined) {
      return showMessage('Stelle ein, wie viele schwarze und weiße Steine es gibt.', true);
    }
    const feedback = { ...values };
    const rejection = options.onSubmit(feedback);
    if (rejection !== null) showMessage(rejectionText(rejection, feedback), true);
  };

  const form = h(
    'form',
    { class: 'rating', submit },
    h('div', { class: 'counters' }, ...counters.map(({ element }) => element)),
    message,
    h(
      'div',
      { class: 'actions' },
      h('button', { type: 'submit', class: 'primary' }, options.submitLabel),
      options.extraButton ?? null,
    ),
  );
  counters.forEach(({ refresh }) => refresh());
  return form;
}
