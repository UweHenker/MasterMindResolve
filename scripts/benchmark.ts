// Löst alle 6.720 Geheimcodes mit beiden Strategien und gibt Markdown aus.
// Jede Regelverletzung (Wiederholung, Endlosschleife, ungültiger Vorschlag)
// wirft im Simulator einen Fehler und beendet den Lauf mit Exit-Code 1.
import { cpus } from 'node:os';
import { ALL_CODES } from '../src/core/rules.ts';
import { firstCandidateStrategy, minimaxStrategy } from '../src/core/strategy.ts';
import { solveAll } from '../tests/support/simulate.ts';

const number = (value: number, digits = 0): string =>
  value.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const runs = [
  { name: 'Minimax', strategy: minimaxStrategy },
  { name: 'Erster Restkandidat', strategy: firstCandidateStrategy },
].map(({ name, strategy }) => {
  const start = performance.now();
  const { summary, computeTimes } = solveAll(strategy);
  return { name, summary, computeTimes, seconds: (performance.now() - start) / 1000 };
});

for (const { name, summary } of runs) {
  if (summary.solved !== ALL_CODES.length) throw new Error(`${name}: nicht alle Codes gelöst.`);
}

const row = (label: string, cells: string[]): string => `| ${label} | ${cells.join(' | ')} |`;
const mostTurns = Math.max(...runs.map(({ summary }) => summary.max));

const lines = [
  `Umgebung: ${cpus()[0]?.model ?? 'unbekannt'}, ${process.platform}/${process.arch}, Node ${process.version}`,
  '',
  row('Messwert', runs.map(({ name }) => name)),
  '|---|---:|---:|',
  row('Gelöste Codes', runs.map(({ summary }) => `${number(summary.solved)} von ${number(ALL_CODES.length)}`)),
  row('Versuche im Mittel', runs.map(({ summary }) => number(summary.mean, 3))),
  row('Median', runs.map(({ summary }) => number(summary.median, 1))),
  row('Maximum', runs.map(({ summary }) => number(summary.max))),
  row('Berechnete Stellungen', runs.map(({ computeTimes }) => number(computeTimes.length))),
  row('Längste Berechnung eines Zuges', runs.map(({ computeTimes }) => `${number(Math.max(...computeTimes), 1)} ms`)),
  row('Gesamtlaufzeit', runs.map(({ seconds }) => `${number(seconds, 1)} s`)),
  '',
  row('Versuche bis zur Lösung', runs.map(({ name }) => name)),
  '|---:|---:|---:|',
  ...Array.from({ length: mostTurns }, (_, i) =>
    row(String(i + 1), runs.map(({ summary }) => number(summary.histogram.get(i + 1) ?? 0))),
  ),
];
console.log(lines.join('\n'));
