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

async function set(scope: Locator, stones: string, target: number): Promise<void> {
  const value = scope.getByRole('spinbutton', { name: stones });
  const steps = target - Number(await value.textContent());
  const button = scope.getByRole('button', { name: `${stones} ${steps > 0 ? 'erhöhen' : 'verringern'}` });
  for (let i = 0; i < Math.abs(steps); i++) await button.click();
  await expect(value).toHaveText(String(target));
}

async function choose(scope: Locator, { black, white }: Feedback): Promise<void> {
  // Erst beide auf 0, damit die Summe unterwegs nie über 5 liegt.
  await set(scope, 'Schwarze Steine', 0);
  await set(scope, 'Weiße Steine', 0);
  await set(scope, 'Schwarze Steine', black);
  await set(scope, 'Weiße Steine', white);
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

  await page.getByRole('button', { name: 'Noch einmal spielen' }).click();
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await waitForSuggestion(page, 1);
  await expect(historyRows(page)).toHaveCount(0);
  await expect(page.locator('.count')).toHaveText('Mögliche Codes6.720');
  expect(errors).toEqual([]);
});

test('erklärt fehlende, unmögliche und zu große Bewertungen', async ({ page }) => {
  await start(page);
  const message = page.locator('.current .message');
  await page.getByRole('button', { name: 'Bewertung bestätigen' }).click();
  await expect(message).toContainText('Stelle ein');
  await rate(page, { black: 4, white: 1 });
  await expect(message).toContainText('4 Schwarz und 1 Weiß gibt es nicht');
  // Über 5 lässt sich gar nicht erst einstellen.
  const more = page.getByRole('button', { name: 'Weiße Steine erhöhen' });
  await expect(more).toHaveAttribute('aria-disabled', 'true');
  await more.click({ force: true });
  await expect(message).toContainText('höchstens 5');
  await expect(page.getByRole('spinbutton', { name: 'Weiße Steine' })).toHaveText('1');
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
  await page.getByRole('button', { name: 'Neues Spiel' }).click();
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(historyRows(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Neues Spiel' }).click();
  await dialog.getByRole('button', { name: 'Neu starten' }).click();
  await waitForSuggestion(page, 1);
  await expect(historyRows(page)).toHaveCount(0);
});

test('ist allein mit der Tastatur bedienbar', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Einstellungen' }).focus();
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
  }
  await expect(slots(page)).toHaveText(['Ro', 'Ge', 'Gn', 'Bl', 'Vi']);
  await page.getByRole('button', { name: 'Grau' }).focus();
  await page.keyboard.press('Tab'); // Auswahl leeren
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await waitForSuggestion(page, 1);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowUp'); // Schwarz 1
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Space'); // Weiß 1 über die Plus-Schaltfläche
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('2'); // Weiß 2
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
  const own = page.locator('.reminder .own-code');
  const ownText = SECRET.map((color) => COLORS[color].name).join(', ');
  await expect(own).toContainText(ownText);
  // Der erste Vorschlag bleibt derselbe wie ohne Eingabe.
  expect(await readSuggestion(page)).toEqual([0, 1, 2, 3, 4]);

  await rate(page, evaluate(await readSuggestion(page), SECRET));
  await waitForSuggestion(page, 2);
  await page.setViewportSize({ width: 360, height: 400 });
  await page.getByText('Regeln und Farben').scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect(own).toBeInViewport({ ratio: 1 });
  expect((await own.boundingBox())!.y).toBeLessThan(40);

  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Zug 1 ändern' }).click();
  await expect(dialog.locator('.own-code')).toContainText(ownText);
  await dialog.getByRole('button', { name: 'Abbrechen' }).click();

  await page.getByRole('button', { name: 'Neues Spiel' }).click();
  await dialog.getByRole('button', { name: 'Neu starten' }).click();
  await waitForSuggestion(page, 1);
  await expect(own).toContainText(ownText);
  await solve(page, 1);
  await expect(own).toContainText(ownText);
  await page.getByRole('button', { name: 'Noch einmal spielen' }).click();
  await expect(page.locator('.slot:disabled')).toHaveCount(5);
});

test('prüft die Eingabe des eigenen Codes', async ({ page }) => {
  await page.goto('/');
  const main = page.locator('main');
  await pick(main, SECRET);
  await main.getByRole('button', { name: 'Violett' }).click();
  await expect(main.getByRole('status')).toContainText('Alle fünf Positionen sind belegt');
  // Eine entfernte Farbe macht genau ihre Position wieder frei.
  await page.getByRole('button', { name: 'Position 2: Grün entfernen' }).click();
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await expect(main.getByRole('status')).toContainText('Es fehlt noch eine Farbe');
  await main.getByRole('button', { name: 'Violett' }).click();
  await expect(slots(page)).toHaveText(['We', 'Vi', 'Ro', 'Ga', 'Bl']);
  await page.getByRole('button', { name: 'Auswahl leeren' }).click();
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await waitForSuggestion(page, 1);
  await expect(page.locator('.reminder .own-code')).toHaveCount(0);

  // Während der Runde nachtragen und wieder entfernen.
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Deinen Code eintragen' }).click();
  await pick(dialog, SECRET);
  await dialog.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.locator('.reminder .own-code')).toContainText('Weiß, Grün, Rot, Grau, Blau');
  await expect(heading(page, 'Vorschlag 1')).toBeVisible();
  await page.getByRole('button', { name: 'Code ändern' }).click();
  await dialog.getByRole('button', { name: 'Auswahl leeren' }).click();
  await dialog.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.locator('.reminder .own-code')).toHaveCount(0);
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
    for (const [selector, height] of [['header', 60], ['.reminder', 52]] as const) {
      const bar = await page.locator(selector).evaluate((e) => [e.scrollWidth - e.clientWidth, e.getBoundingClientRect().height]);
      expect(bar, `${selector} bei ${width}px`).toEqual([0, height]);
    }
  }
  await page.getByRole('button', { name: 'Zug 1 ändern' }).click();
  await check();
  await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();

  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('radio', { name: 'Dunkel' }).check();
  await page.getByRole('switch', { name: 'Symbole' }).check();
  await check();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await check();
  await page.getByRole('button', { name: 'Zug 1 ändern' }).click();
  await check();
});

test('merkt sich Erscheinungsbild und Symbole', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await start(page);
  const root = page.locator('html');
  const symbols = page.locator('.current .swatch .icon');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(symbols.first()).toBeHidden();
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveAttribute('data-theme', 'light');

  // Umschalten lässt eine begonnene Bewertung stehen.
  await choose(page.locator('.current'), { black: 1, white: 2 });
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('radio', { name: 'Dunkel' }).check();
  await page.getByRole('switch', { name: 'Symbole' }).check();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(symbols.first()).toBeVisible();
  await expect(page.getByRole('spinbutton', { name: 'Weiße Steine' })).toHaveText('2');
  await page.getByRole('button', { name: 'Bewertung bestätigen' }).click();
  await waitForSuggestion(page, 2);
  await expect(page.locator('.history .swatch .icon').first()).toBeVisible();

  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.color-choice .icon').first()).toBeVisible();
  await page.getByRole('button', { name: 'Erscheinungsbild: Dunkel' }).click();
  await expect(page.getByRole('button', { name: 'Erscheinungsbild: System' })).toBeFocused();
  await expect(root).toHaveAttribute('data-theme', 'light');
});

test('funktioniert ohne lokalen Speicher', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('gesperrt', 'SecurityError');
      },
    });
  });
  await start(page);
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('radio', { name: 'Dunkel' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('dialog')).toContainText('Der Speicher ist nicht verfügbar');
});

test('blendet den eigenen Code aus und zeigt den Stand der Runde', async ({ page }) => {
  await page.goto('/');
  await pick(page.locator('main'), SECRET);
  await page.getByRole('button', { name: 'Runde starten' }).click();
  await waitForSuggestion(page, 1);
  await expect(page.locator('.status')).toContainText('Ausgeschlossen0 0 %');
  await rate(page, evaluate(await readSuggestion(page), SECRET));
  await waitForSuggestion(page, 2);
  await expect(page.locator('.status')).toContainText('Versuch2');
  await expect(page.locator('.status')).toContainText('Mögliche Codes1.920');
  await expect(page.locator('.status')).toContainText('Ausgeschlossen4.800 71,4 %');

  const own = page.locator('.reminder .own-code');
  await page.getByRole('button', { name: 'Code ausblenden' }).click();
  await expect(own).not.toContainText('Weiß');
  await page.getByRole('button', { name: 'Zug 1 ändern' }).click();
  await expect(page.getByRole('dialog').locator('.own-code')).toHaveCount(0);
  await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
  await rate(page, evaluate(await readSuggestion(page), SECRET));
  await waitForSuggestion(page, 3);
  // Neuester Zug zuerst.
  await expect(historyRows(page).locator('th')).toHaveText(['2', '1']);
  await expect(own).not.toContainText('Weiß');
  await page.getByRole('button', { name: 'Code einblenden' }).click();
  await expect(own).toContainText('Weiß');
});
