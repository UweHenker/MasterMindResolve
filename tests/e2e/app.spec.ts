import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { evaluate } from '../../src/core/feedback.ts';
import type { Code, ColorId, Feedback } from '../../src/core/rules.ts';
import { COLORS } from '../../src/ui/colors.ts';

const SECRET: Code = [6, 2, 0, 7, 3];
const NAMES = Object.values(COLORS).map(({ name }) => name);

const heading = (page: Page, name: string | RegExp): Locator =>
  page.getByRole('heading', { level: 2, name });
const historyRows = (page: Page): Locator => page.locator('.history tbody tr');

const slots = (page: Page): Locator => page.locator('.slot .swatch');

async function pick(scope: Locator, code: Code): Promise<void> {
  const colors = scope.getByRole('group', { name: 'Farben' });
  for (const color of code) await colors.getByRole('button', { name: COLORS[color].name }).click();
}

async function start(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await waitForSuggestion(page, 1);
}

async function waitForSuggestion(page: Page, turn: number): Promise<void> {
  await expect(heading(page, `Vorschlag ${turn}`)).toBeVisible();
  await expect(page.locator('.current .code')).toBeVisible();
}

async function readSuggestion(page: Page): Promise<Code> {
  const names = await page.locator('.current .color-name').allTextContents();
  return names.map((name) => NAMES.indexOf(name) as ColorId) as unknown as Code;
}

async function choose(scope: Locator, { black, white }: Feedback): Promise<void> {
  await scope.getByRole('group', { name: 'Schwarz' }).getByRole('radio', { name: String(black) }).check();
  await scope.getByRole('group', { name: 'Weiß' }).getByRole('radio', { name: String(white) }).check();
}

async function rate(page: Page, feedback: Feedback): Promise<void> {
  await choose(page.locator('.current'), feedback);
  await page.getByRole('button', { name: 'Bewertung bestätigen' }).click();
}

async function solve(page: Page, fromTurn: number): Promise<number> {
  for (let turn = fromTurn; ; turn++) {
    await waitForSuggestion(page, turn);
    const feedback = evaluate(await readSuggestion(page), SECRET);
    await rate(page, feedback);
    if (feedback.black === 5) return turn;
  }
}

test('spielt eine ganze Runde und beginnt danach eine neue', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page);
  const turns = await solve(page, 1);
  await expect(heading(page, `Gelöst nach ${turns} Versuchen`)).toBeVisible();
  expect(await readSuggestion(page)).toEqual([...SECRET]);
  await expect(historyRows(page)).toHaveCount(turns);
  await expect(page.getByRole('button', { name: 'Bewertung bestätigen' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Neue Runde' }).click();
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await waitForSuggestion(page, 1);
  await expect(historyRows(page)).toHaveCount(0);
  await expect(page.locator('.count')).toHaveText('6.720 mögliche Codes');
  expect(errors).toEqual([]);
});

test('erklärt fehlende, unmögliche und zu große Bewertungen', async ({ page }) => {
  await start(page);
  const message = page.locator('.current .message');
  await page.getByRole('button', { name: 'Bewertung bestätigen' }).click();
  await expect(message).toContainText('Wähle je eine Zahl');
  await rate(page, { black: 4, white: 1 });
  await expect(message).toContainText('4 Schwarz und 1 Weiß gibt es nicht');
  await rate(page, { black: 4, white: 4 });
  await expect(message).toContainText('höchstens 5');
  await rate(page, { black: 0, white: 1 });
  await expect(message).toContainText('mindestens 2');
  await expect(historyRows(page)).toHaveCount(0);
  await choose(page.locator('.current'), { black: 1, white: 2 });
  await expect(message).toContainText(/Danach bleiben [\d.]+ mögliche Codes/);
});

test('meldet Widersprüche und lässt frühere Züge korrigieren', async ({ page }) => {
  await start(page);
  // Falsche erste Bewertung; danach ehrlich weiter, bis der Widerspruch auffällt.
  const honest = evaluate(await readSuggestion(page), SECRET);
  await rate(page, { black: honest.black + 1, white: honest.white - 1 });
  const contradiction = page.getByText('Diese Bewertung passt zu keinem Code');
  let turn = 2;
  for (; turn < 12; turn++) {
    await waitForSuggestion(page, turn);
    await choose(page.locator('.current'), evaluate(await readSuggestion(page), SECRET));
    if (await contradiction.isVisible()) break;
    await page.getByRole('button', { name: 'Bewertung bestätigen' }).click();
  }
  await page.getByRole('button', { name: 'Bewertung bestätigen' }).click();
  await expect(contradiction).toBeVisible();
  await expect(historyRows(page)).toHaveCount(turn - 1);

  // Abbrechen verändert nichts.
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Zug 1 ändern' }).click();
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(historyRows(page)).toHaveCount(turn - 1);

  await page.getByRole('button', { name: 'Zug 1 ändern' }).click();
  await expect(dialog).toContainText(/verworfen/);
  await dialog.getByRole('button', { name: 'Änderung übernehmen' }).click();
  await expect(dialog).toContainText('Das ist die bisherige Bewertung');
  await choose(dialog, honest);
  await dialog.getByRole('button', { name: 'Änderung übernehmen' }).click();
  await expect(dialog).toBeHidden();
  await expect(historyRows(page)).toHaveCount(1);
  await solve(page, 2);
  await expect(heading(page, /^Gelöst/)).toBeVisible();
});

test('Doppelklick erzeugt keinen doppelten Zug', async ({ page }) => {
  await start(page);
  await choose(page.locator('.current'), { black: 1, white: 2 });
  await page.getByRole('button', { name: 'Bewertung bestätigen' }).dblclick();
  await waitForSuggestion(page, 2);
  await expect(historyRows(page)).toHaveCount(1);
});

test('fragt vor dem Neustart nach', async ({ page }) => {
  await start(page);
  await rate(page, { black: 1, white: 2 });
  await waitForSuggestion(page, 2);
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Runde neu starten' }).click();
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(historyRows(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Runde neu starten' }).click();
  await dialog.getByRole('button', { name: 'Neu starten' }).click();
  await waitForSuggestion(page, 1);
  await expect(historyRows(page)).toHaveCount(0);
});

test('ist allein mit der Tastatur bedienbar', async ({ page }) => {
  await page.goto('/');
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
  }
  await expect(slots(page)).toHaveText(['Ro', 'Or', 'Ge', 'Gr', 'Tü']);
  await page.getByRole('button', { name: 'Rosa' }).focus();
  await page.keyboard.press('Tab'); // Auswahl leeren
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await waitForSuggestion(page, 1);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space'); // Schwarz 0
  await page.keyboard.press('ArrowRight'); // Schwarz 1
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space'); // Weiß 0
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight'); // Weiß 2
  await page.keyboard.press('Enter');
  await waitForSuggestion(page, 2);
  await expect(historyRows(page).locator('.numeric')).toHaveText(['1', '2', /\d/]);
});

test('bleibt nach einem Fehler der Berechnung bedienbar', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.Worker;
    let failures = 2; // Vite versucht es nach dem ersten Fehler selbst noch einmal.
    window.Worker = class extends Original {
      constructor(url: string | URL, options?: WorkerOptions) {
        if (failures-- > 0) throw new Error('Testfehler');
        super(url, options);
      }
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await expect(heading(page, /konnte nicht berechnet werden/)).toBeVisible();
  await page.getByRole('button', { name: 'Noch einmal berechnen' }).click();
  await waitForSuggestion(page, 1);
});

test('zeigt den eigenen Code während der ganzen Runde oben an', async ({ page }) => {
  await page.goto('/');
  await pick(page.locator('main'), SECRET);
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await waitForSuggestion(page, 1);
  const own = page.locator('header .own-code');
  const ownText = SECRET.map((color) => COLORS[color].name).join(', ');
  await expect(own).toContainText(ownText);
  // Der erste Vorschlag bleibt derselbe wie ohne Eingabe.
  expect(await readSuggestion(page)).toEqual([0, 1, 2, 3, 4]);

  await rate(page, evaluate(await readSuggestion(page), SECRET));
  await waitForSuggestion(page, 2);
  await page.setViewportSize({ width: 360, height: 400 });
  await page.getByRole('button', { name: 'Runde neu starten' }).scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect(own).toBeInViewport({ ratio: 1 });
  expect((await own.boundingBox())!.y).toBeLessThan(40);

  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Zug 1 ändern' }).click();
  await expect(dialog.locator('.own-code')).toContainText(ownText);
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();

  await page.getByRole('button', { name: 'Runde neu starten' }).click();
  await dialog.getByRole('button', { name: 'Neu starten' }).click();
  await waitForSuggestion(page, 1);
  await expect(own).toContainText(ownText);
  await solve(page, 1);
  await expect(own).toContainText(ownText);
  await page.getByRole('button', { name: 'Neue Runde' }).click();
  await expect(page.locator('.slot:disabled')).toHaveCount(5);
});

test('prüft die Eingabe des eigenen Codes', async ({ page }) => {
  await page.goto('/');
  const main = page.locator('main');
  await pick(main, SECRET);
  await main.getByRole('button', { name: 'Blau' }).click();
  await expect(main.getByRole('status')).toContainText('Alle fünf Positionen sind belegt');
  // Eine entfernte Farbe macht genau ihre Position wieder frei.
  await page.getByRole('button', { name: 'Position 2: Gelb entfernen' }).click();
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await expect(main.getByRole('status')).toContainText('Es fehlt noch eine Farbe');
  await main.getByRole('button', { name: 'Blau' }).click();
  await expect(slots(page)).toHaveText(['Vi', 'Bl', 'Ro', 'Rs', 'Gr']);
  await page.getByRole('button', { name: 'Auswahl leeren' }).click();
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await waitForSuggestion(page, 1);
  await expect(page.locator('header .own-code')).toHaveCount(0);

  // Während der Runde nachtragen und wieder entfernen.
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Deinen Code eintragen' }).click();
  await pick(dialog, SECRET);
  await dialog.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.locator('header .own-code')).toContainText('Violett, Gelb, Rot, Rosa, Grün');
  await expect(heading(page, 'Vorschlag 1')).toBeVisible();
  await page.getByRole('button', { name: 'Code ändern' }).click();
  await dialog.getByRole('button', { name: 'Auswahl leeren' }).click();
  await dialog.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.locator('header .own-code')).toHaveCount(0);
});

test('ist barrierearm und läuft nicht seitlich über', async ({ page }) => {
  const check = async (): Promise<void> => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  };
  await page.goto('/');
  await pick(page.locator('main'), SECRET);
  await check();
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await waitForSuggestion(page, 1);
  await rate(page, { black: 1, white: 2 });
  await waitForSuggestion(page, 2);
  await check();
  const history = page.locator('.history');
  for (const width of [360, 375, 412, 840, 960, 1200]) {
    await page.setViewportSize({ width, height: 800 });
    const hidden = await history.evaluate((panel) => panel.scrollWidth - panel.clientWidth);
    expect(hidden, `Verlauf bei ${width}px`).toBe(0);
    const header = await page.locator('header').evaluate((e) => [e.scrollWidth - e.clientWidth, e.getBoundingClientRect().height]);
    expect(header, `Kopfzeile bei ${width}px`).toEqual([0, 60]);
  }
  await page.getByRole('button', { name: 'Zug 1 ändern' }).click();
  await check();
});
