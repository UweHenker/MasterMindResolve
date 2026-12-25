# Benchmark

Gelöst werden alle 6.720 möglichen Geheimcodes, jeweils vom ersten Vorschlag bis zur bestätigten Lösung (5 Schwarz). Der bestätigende Zug zählt mit. Verglichen wird die Minimax-Strategie der App mit einfachem Raten, das immer den ersten noch möglichen Code nimmt.

Der Lauf bricht mit einem Fehler ab, wenn ein Vorschlag ungültig ist oder sich wiederholt, eine korrekte Bewertung abgelehnt wird, der Geheimcode aus der Kandidatenmenge fällt oder die Menge nicht schrumpft.

Wiederholen mit `npm run benchmark`. Zugzahlen sind auf jedem Rechner gleich, Laufzeiten nicht.

## Ergebnis

Umgebung: Apple M1 Max, darwin/arm64, Node v22.23.5

| Messwert | Minimax | Erster Restkandidat |
|---|---:|---:|
| Gelöste Codes | 6.720 von 6.720 | 6.720 von 6.720 |
| Versuche im Mittel | 5,234 | 5,404 |
| Median | 5,0 | 5,0 |
| Maximum | 7 | 9 |
| Berechnete Stellungen | 7.076 | 6.720 |
| Längste Berechnung eines Zuges | 228,8 ms | 0,0 ms |
| Gesamtlaufzeit | 9,3 s | 6,7 s |

| Versuche bis zur Lösung | Minimax | Erster Restkandidat |
|---:|---:|---:|
| 1 | 1 | 1 |
| 2 | 6 | 16 |
| 3 | 61 | 151 |
| 4 | 884 | 911 |
| 5 | 3.228 | 2.467 |
| 6 | 2.480 | 2.422 |
| 7 | 60 | 698 |
| 8 | 0 | 53 |
| 9 | 0 | 1 |

## Einordnung

- Minimax braucht im Mittel 0,17 Versuche weniger. Deutlicher ist der Unterschied bei langen Runden: 60 statt 752 Codes brauchen sieben oder mehr Versuche, und keiner mehr als sieben.
- Einfaches Raten trifft öfter schon nach zwei bis vier Versuchen (1.078 statt 951 Codes), weil Minimax auch Vorschläge macht, die selbst nicht die Lösung sein können.
- Die Laufzeiten stammen aus dem Simulator, der jede Stellung nur einmal berechnet. Die längste Einzelberechnung ist die Wartezeit, die auf diesem Rechner höchstens für einen Vorschlag anfällt.
- Der Benchmark belegt die Zugzahlen dieser Strategie, nicht, dass sie optimal ist.
