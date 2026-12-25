// Läuft in der Seite der gebauten App (siehe --smoke-test in main.swift):
// falsche Bewertung, Korrektur, Lösung, neue Runde und Neustart.
const secret = ['Weiß', 'Grün', 'Rot', 'Grau', 'Blau'];
const find = (selector) => document.querySelector(selector);

async function waitFor(description, condition) {
  for (let i = 0; i < 400; i++) {
    const value = condition();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`Nicht eingetreten: ${description}`);
}

function click(text, scope = document) {
  const button = [...scope.querySelectorAll('button')].find((b) => b.textContent === text);
  if (!button) throw new Error(`Knopf fehlt: ${text}`);
  button.click();
}

const suggestion = (turn) =>
  waitFor(`Vorschlag ${turn}`, () => {
    if (find('.current h2')?.textContent !== `Vorschlag ${turn}`) return null;
    const names = [...document.querySelectorAll('.current .color-name')].map((n) => n.textContent);
    return names.length === 5 ? names : null;
  });

function feedback(guess) {
  const black = guess.filter((name, i) => secret[i] === name).length;
  return { black, white: guess.filter((name) => secret.includes(name)).length - black };
}

function rate(scope, { black, white }, button) {
  // Erst beide auf 0, damit die Summe unterwegs nie über 5 liegt.
  for (const target of [{ black: 0, white: 0 }, { black, white }]) {
    for (const [stone, count] of Object.entries(target)) {
      const [less, more] = scope.querySelectorAll(`[data-stone=${stone}] .step`);
      const value = () => Number(scope.querySelector(`[data-stone=${stone}] .value`).textContent);
      while (value() > count) less.click();
      while (value() < count) more.click();
    }
  }
  click(button, scope);
}

const rows = () => document.querySelectorAll('.history tbody tr').length;

// WebKit meldet die Seite als geladen, bevor das Modulskript gelaufen ist.
await waitFor('Startansicht', () => find('.intro button'));
for (const name of secret) {
  [...document.querySelectorAll('.color-choice')].find((b) => b.textContent.endsWith(name)).click();
}
click('Runde starten');
const honest = feedback(await suggestion(1));
rate(find('.current'), { black: honest.black + 1, white: honest.white - 1 }, 'Bewertung bestätigen');
await suggestion(2);
click('Ändern');
rate(find('dialog'), honest, 'Änderung übernehmen');

if (!find('.reminder .own-code').textContent.includes(secret.join(', '))) throw new Error('Eigener Code fehlt oben');

let turn = 1;
let solved = false;
while (!solved) {
  const result = feedback(await suggestion(++turn));
  rate(find('.current'), result, 'Bewertung bestätigen');
  solved = result.black === 5;
}
await waitFor('Lösung', () => find('.current h2').textContent.startsWith('Gelöst'));
if (rows() !== turn) throw new Error(`Verlauf hat ${rows()} statt ${turn} Züge`);

click('Noch einmal spielen');
await waitFor('Startansicht', () => find('.intro button'));
click('Runde starten');
await suggestion(1);
rate(find('.current'), honest, 'Bewertung bestätigen');
await suggestion(2);
click('Neues Spiel');
click('Neu starten', find('dialog'));
await suggestion(1);
if (rows() !== 0) throw new Error('Neustart hat den Verlauf nicht geleert');
return `gelöst nach ${turn} Versuchen, Korrektur und Neustart in Ordnung`;
