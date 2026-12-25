import { ALL_CODES, type Code } from '../core/rules.ts';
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
  type Rejection,
} from '../game/session.ts';
import { createAppearance } from './appearance.ts';
import { codePicker } from './code-picker.ts';
import { COLORS } from './colors.ts';
import { h } from './dom.ts';
import { icon } from './icons.ts';
import { formatCodes, formatNumber, ratingForm, stone } from './rating.ts';
import { createSolverClient } from './solver-client.ts';
import { codeText, miniCode, palette, swatch } from './swatch.ts';

const attempts = (count: number): string => (count === 1 ? 'einem Versuch' : `${count} Versuchen`);

/** Abgerundet, damit nie 100 % dasteht, solange noch ein Code übrig ist. */
const formatPercent = (share: number): string =>
  `${(Math.floor(share * 1000) / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`;

function codeRow(code: Code): HTMLElement {
  return h(
    'ol',
    { class: 'code', 'aria-label': 'Farben von Position 1 bis 5' },
    ...code.map((color, index) =>
      h(
        'li',
        {},
        h('span', { class: 'position', 'aria-hidden': 'true' }, String(index + 1)),
        swatch(color),
        h('span', { class: 'color-name' }, COLORS[color].name),
      ),
    ),
  );
}

function rules(): HTMLElement {
  return h(
    'ol',
    { class: 'rules' },
    h('li', {}, 'Denk dir fünf verschiedene Farben in fester Reihenfolge aus.'),
    h('li', {}, 'Vergleiche jeden Vorschlag mit deinem Code. Schwarz zählt richtige Farben an richtiger Position, Weiß richtige Farben an falscher Position.'),
    h('li', {}, 'Bestätige beide Zahlen. Bei 5 Schwarz ist dein Code gefunden.'),
  );
}

export function mountApp(root: HTMLElement): void {
  let session: Session = createSession();
  // Reine Merkhilfe für die Anzeige: Weder Spielzustand noch Löser erhalten sie.
  let ownCode: Code | null = null;
  let ownCodeHidden = false;

  const solver = createSolverClient(
    (id, guess) => update(receiveSuggestion(session, id, guess)),
    (id) => update(failSuggestion(session, id)),
  );

  const appearance = createAppearance();
  const newGame = h('button', { type: 'button', class: 'small', click: requestRestart }, 'Neues Spiel');
  const header = h(
    'header',
    { class: 'top' },
    h('h1', {}, 'Farbcode-Löser'),
    appearance.themeButton,
    h(
      'button',
      { type: 'button', class: 'icon-button', 'aria-label': 'Einstellungen', title: 'Einstellungen', click: openSettings },
      icon('settings'),
    ),
    newGame,
  );
  const reminder = h('section', { class: 'reminder', 'aria-label': 'Merkhilfe' });
  const main = h('main', {});
  const announcer = h('p', { class: 'visually-hidden', role: 'status' });
  const dialog = h('dialog', { 'aria-labelledby': 'dialog-title', close: () => dialog.replaceChildren() });
  root.replaceChildren(
    header,
    reminder,
    main,
    announcer,
    dialog,
  );

  function update(next: Session): void {
    if (next === session) return;
    const needsSuggestion = next.phase === 'computing' && next.requestId !== session.requestId;
    session = next;
    render();
    if (needsSuggestion) solver.request(session.requestId, session.history);
  }

  function apply(result: SessionResult): Rejection | null {
    if (!result.ok) return result.reason;
    if (dialog.open) dialog.close();
    update(result.session);
    return null;
  }

  function openDialog(title: string, ...content: (Node | string)[]): void {
    dialog.replaceChildren(h('h2', { id: 'dialog-title' }, title), ...content);
    dialog.showModal();
  }

  const cancelButton = (): HTMLElement =>
    h('button', { type: 'button', click: () => dialog.close() }, 'Abbrechen');

  function openSettings(): void {
    openDialog(
      'Einstellungen',
      appearance.settings(),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'primary', click: () => dialog.close() }, 'Fertig')),
    );
  }

  function requestRestart(): void {
    if (session.phase === 'solved') {
      // Zur nächsten Runde gehört ein neuer Code.
      ownCode = null;
      ownCodeHidden = false;
      return update(returnToStart(session));
    }
    openDialog(
      'Neues Spiel beginnen?',
      h(
        'p',
        {},
        `Verlauf und Bewertungen dieser Runde gehen verloren.${ownCode ? ' Dein eingetragener Code bleibt stehen.' : ''}`,
      ),
      h(
        'div',
        { class: 'actions' },
        h(
          'button',
          {
            type: 'button',
            class: 'primary',
            click: () => {
              dialog.close();
              update(startRound(session));
            },
          },
          'Neu starten',
        ),
        cancelButton(),
      ),
    );
  }

  function openCorrection(turnNumber: number): void {
    const turn = session.history[turnNumber - 1];
    if (turn === undefined) return;
    const later = session.history.length - turnNumber;
    const consequence =
      later === 0
        ? 'Der nächste Vorschlag wird mit der neuen Bewertung berechnet.'
        : later === 1
          ? `Zug ${turnNumber + 1} beruht auf der alten Bewertung und wird verworfen.`
          : `Die Züge ${turnNumber + 1} bis ${session.history.length} beruhen auf der alten Bewertung und werden verworfen.`;
    openDialog(
      `Zug ${turnNumber} ändern`,
      // Der Dialog verdeckt die Merkhilfe, daher steht der Code hier noch einmal.
      ...(ownCode && !ownCodeHidden ? [ownCodeRow(ownCode)] : []),
      codeRow(turn.guess),
      h('p', {}, consequence),
      ratingForm({
        guess: turn.guess,
        candidates: candidatesBeforeTurn(session, turnNumber),
        initial: turn.feedback,
        submitLabel: 'Änderung übernehmen',
        onSubmit: (feedback) => apply(correctFeedback(session, turnNumber, feedback)),
        extraButton: cancelButton(),
      }),
    );
  }

  function ownCodeRow(code: Code): HTMLElement {
    return h('p', { class: 'own-code' }, h('span', { class: 'own-code-label' }, 'Dein Code'), miniCode(code));
  }

  function openOwnCode(): void {
    const picker = codePicker(ownCode);
    openDialog(
      ownCode ? 'Deinen Code ändern' : 'Deinen Code eintragen',
      h('p', {}, 'Nur als Merkhilfe für dich. Die Vorschläge richten sich allein nach deinen Bewertungen.'),
      picker.element,
      h(
        'div',
        { class: 'actions' },
        h(
          'button',
          {
            type: 'button',
            class: 'primary',
            click: () => {
              const code = picker.read();
              if (code === 'incomplete') return;
              ownCode = code;
              ownCodeHidden = false;
              dialog.close();
              renderReminder();
              reminder.querySelector('button')?.focus();
            },
          },
          'Übernehmen',
        ),
        cancelButton(),
      ),
    );
  }

  function renderReminder(): void {
    const playing = session.phase !== 'ready';
    newGame.hidden = !playing;
    reminder.hidden = !playing;
    reminder.classList.toggle('has-code', ownCode !== null);
    const edit = h(
      'button',
      { type: 'button', class: 'small', click: openOwnCode },
      ownCode ? 'Code ändern' : 'Deinen Code eintragen',
    );
    if (ownCode === null) return reminder.replaceChildren(edit);
    reminder.replaceChildren(
      ownCodeHidden
        ? h('p', { class: 'own-code' }, h('span', { class: 'own-code-label' }, 'Dein Code'), 'ausgeblendet')
        : ownCodeRow(ownCode),
      h(
        'button',
        {
          type: 'button',
          class: 'small',
          'aria-label': ownCodeHidden ? 'Code einblenden' : 'Code ausblenden',
          click: () => {
            ownCodeHidden = !ownCodeHidden;
            renderReminder();
            reminder.querySelector('button')?.focus();
          },
        },
        ownCodeHidden ? 'Einblenden' : 'Ausblenden',
      ),
      edit,
    );
  }

  function readyView(): HTMLElement {
    const picker = codePicker(ownCode);
    return h(
      'section',
      { class: 'panel intro' },
      h('h2', {}, 'Denk dir einen Code aus. Ich finde ihn.'),
      rules(),
      h('h3', {}, 'Dein Code als Merkhilfe (freiwillig)'),
      h('p', {}, 'Tippe die Farben in deiner Reihenfolge an. Sie stehen dann während der Runde oben. Die Vorschläge richten sich allein nach deinen Bewertungen.'),
      picker.element,
      h(
        'button',
        {
          type: 'button',
          class: 'primary',
          click: () => {
            const code = picker.read();
            if (code === 'incomplete') return;
            ownCode = code;
            update(startRound(session));
          },
        },
        'Runde starten',
      ),
    );
  }

  function currentPanel(): HTMLElement {
    const turnNumber = session.history.length + 1;
    const heading = (text: string): HTMLElement => h('h2', { tabindex: -1, 'data-focus': true }, text);

    if (session.phase === 'solved') {
      const solution = session.history.at(-1)!;
      return h(
        'section',
        { class: 'panel current solved' },
        heading(`Gelöst nach ${attempts(session.history.length)}`),
        codeRow(solution.guess),
        h('p', {}, 'Das ist dein Code, bestätigt mit 5 Schwarz. Stimmt das nicht? Dann ändere die Bewertung im Verlauf.'),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'primary', click: requestRestart }, 'Noch einmal spielen')),
      );
    }
    if (session.phase === 'error') {
      return h(
        'section',
        { class: 'panel current' },
        heading('Der nächste Vorschlag konnte nicht berechnet werden'),
        h('p', {}, 'Dein Verlauf ist noch da. Versuche es noch einmal.'),
        h(
          'div',
          { class: 'actions' },
          h('button', { type: 'button', class: 'primary', click: () => update(retrySuggestion(session)) }, 'Noch einmal berechnen'),
        ),
      );
    }
    if (session.suggestion === null) {
      return h(
        'section',
        { class: 'panel current', 'aria-busy': 'true' },
        heading(`Vorschlag ${turnNumber}`),
        h('p', { class: 'computing' }, 'Wird berechnet …'),
      );
    }
    const isOnlyOne = session.candidates.length === 1;
    return h(
      'section',
      { class: 'panel current' },
      heading(`Vorschlag ${turnNumber}`),
      codeRow(session.suggestion),
      isOnlyOne
        ? h('p', {}, 'Nur dieser Code ist noch möglich. Stimmt er, bestätige 5 Schwarz und 0 Weiß.')
        : null,
      ratingForm({
        guess: session.suggestion,
        candidates: session.candidates,
        submitLabel: 'Bewertung bestätigen',
        onSubmit: (feedback) => apply(submitFeedback(session, turnNumber, feedback)),
      }),
    );
  }

  function statusPanel(): HTMLElement {
    const total = ALL_CODES.length;
    const count = session.candidates.length;
    const excluded = total - count;
    const solved = session.phase === 'solved';
    const stat = (className: string, label: string, value: string, detail = ''): HTMLElement =>
      h('div', { class: className }, h('dt', {}, label), h('dd', {}, h('strong', {}, value), detail));
    return h(
      'section',
      { class: 'panel status', 'aria-label': 'Fortschritt' },
      h(
        'dl',
        {},
        stat('attempt', solved ? 'Versuche' : 'Versuch', String(session.history.length + (solved ? 0 : 1))),
        stat('count', count === 1 ? 'Möglicher Code' : 'Mögliche Codes', formatNumber(count)),
        stat('excluded', 'Ausgeschlossen', formatNumber(excluded), ` ${formatPercent(excluded / total)}`),
      ),
      h('div', { class: 'meter', 'aria-hidden': 'true' }, h('span', { style: `width:${(excluded / total) * 100}%` })),
    );
  }

  function historyPanel(): HTMLElement {
    const rows = session.history
      .map(({ guess, feedback, remaining }, index) =>
        h(
          'tr',
          {},
          h('th', { scope: 'row' }, String(index + 1)),
          h('td', {}, miniCode(guess)),
          h('td', { class: 'numeric' }, String(feedback.black)),
          h('td', { class: 'numeric' }, String(feedback.white)),
          h(
            'td',
            { class: 'numeric remaining' },
            formatNumber(remaining),
            // Logarithmisch, weil jeder Zug die Menge um einen Faktor verkleinert.
            h(
              'span',
              { class: 'meter', 'aria-hidden': 'true' },
              h('span', { style: `width:${(Math.log(remaining) / Math.log(ALL_CODES.length)) * 100}%` }),
            ),
          ),
          h(
            'td',
            {},
            h(
              'button',
              { type: 'button', class: 'small', 'aria-label': `Zug ${index + 1} ändern`, click: () => openCorrection(index + 1) },
              'Ändern',
            ),
          ),
        ),
      )
      .reverse();
    const stoneColumn = (key: 'black' | 'white', name: string): HTMLElement =>
      h('th', { scope: 'col', class: 'numeric', title: name }, stone(key), h('span', { class: 'visually-hidden' }, name));
    return h(
      'section',
      { class: 'panel history' },
      h('h2', {}, 'Verlauf'),
      ...(rows.length === 0
        ? [h('p', { class: 'hint' }, 'Bewertete Vorschläge erscheinen hier und lassen sich nachträglich ändern.')]
        : [
            h(
              'table',
              {},
              h(
                'thead',
                {},
                h(
                  'tr',
                  {},
                  h('th', { scope: 'col' }, 'Zug'),
                  h('th', { scope: 'col' }, 'Farben'),
                  stoneColumn('black', 'Schwarz'),
                  stoneColumn('white', 'Weiß'),
                  h('th', { scope: 'col', class: 'numeric' }, 'Übrig'),
                  h('td', {}),
                ),
              ),
              h('tbody', {}, ...rows),
            ),
            h('p', { class: 'hint' }, 'Neuester Zug oben. Balken: übrige Codes, logarithmisch.'),
          ]),
    );
  }

  function announcement(): string {
    if (session.phase === 'awaiting-feedback' && session.suggestion !== null) {
      return `Vorschlag ${session.history.length + 1}: ${codeText(session.suggestion)}. ${formatCodes(session.candidates.length)}.`;
    }
    return '';
  }

  function render(): void {
    renderReminder();
    if (session.phase === 'ready') {
      main.replaceChildren(readyView());
      return;
    }
    main.replaceChildren(
      statusPanel(),
      h(
        'div',
        { class: 'cockpit' },
        currentPanel(),
        h(
          'div',
          { class: 'side' },
          historyPanel(),
          h('details', { class: 'panel' }, h('summary', {}, 'Regeln und Farben'), rules(), palette()),
        ),
      ),
    );
    announcer.textContent = announcement();
    // Das Neuzeichnen entfernt das fokussierte Element; so geht es beim Zug weiter.
    main.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true });
    if (session.phase !== 'computing' && main.getBoundingClientRect().top < reminder.offsetHeight - 1) {
      main.scrollIntoView({ block: 'start' });
    }
  }

  render();
}
