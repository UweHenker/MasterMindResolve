# Architektur und Algorithmus

## Schichten

| Ordner | Aufgabe | Darf verwenden |
|---|---|---|
| `src/core` | Regeln, Bewertung, Kandidatenmenge, Strategie | nur sich selbst |
| `src/game` | Spielzustand als unveränderliche Werte und reine Funktionen | `core` |
| `src/ui` | Darstellung, Farbnamen, Web Worker | `core`, `game` |
| `windows` | native Hülle und Installer für die [Windows-App](windows.md) | fertiger Web-Build |
| `macos` | native Hülle für die [macOS-App](macos.md) | fertiger Web-Build |

`tsconfig.core.json` prüft `core` und `game` ohne DOM- und Node-Typen. Ein Zugriff auf Browser-APIs in diesen Schichten bricht den Build ab.

Der geheime Code kommt im Spielzustand nicht vor. Trägt der Spieler ihn als Merkhilfe ein, bleibt er in der Oberfläche (`ownCode` in `src/ui/app.ts`); der Web Worker erhält nur den Verlauf aus Vorschlägen und Bewertungen. Nur der Test-Simulator in `tests/support` kennt ihn und ersetzt dort den bewertenden Spieler.

## Darstellung und Einstellungen

- **Farben:** `src/ui/colors.ts` ordnet den Farb-IDs 0 bis 7 Name, Kürzel, Farbwert und Symbol zu. Regeln und Löser kennen nur die IDs; eine neue Palette ändert dort nichts.
- **Erscheinungsbild:** `src/ui/appearance.ts` setzt `data-theme` (`light` oder `dark`) und `data-symbols` am Wurzelelement. Alles Weitere regeln die Variablen in `styles.css`. Es wird nichts neu gezeichnet, eine begonnene Bewertung bleibt also stehen.
- **Speicher:** `src/ui/preferences.ts` legt beide Einstellungen in `localStorage` ab. Ungültige Werte und ein gesperrter Speicher führen zum Standard: Systemeinstellung, keine Symbole.

## Technische Entscheidungen

- **TypeScript und Vite ohne UI-Framework.** Die Oberfläche besteht aus zwei Ansichten und einem Dialog; ein Framework würde mehr Abhängigkeiten als Nutzen bringen.
- **Vitest** für Unit-Tests, **Playwright** mit installiertem Chrome für Browsertests.
- **Eine einzige HTML-Datei als Build.** Browser laden Skriptmodule nicht über `file://`. Mit eingebettetem Skript und Worker genügt ein Doppelklick auf die Datei.
- **TypeScript 6.0:** `typescript-eslint` unterstützt 7.x noch nicht.

## Kandidatenmenge

Zu Beginn sind alle 6.720 Codes möglich. Nach jeder Bewertung bleiben genau die Codes, die gegenüber dem Vorschlag dieselbe Bewertung ergeben hätten. Eine leere Menge bedeutet einen Widerspruch; die Bewertung wird dann abgelehnt.

Vorab werden Bewertungen abgewiesen, die nie vorkommen können: Summe über 5, 4 Schwarz mit 1 Weiß, und eine Summe unter 2. Letzteres, weil zwei Codes aus je fünf von acht Farben immer mindestens zwei Farben teilen.

Bei einer Korrektur wird die Menge aus dem Verlauf bis zu diesem Zug vollständig neu berechnet.

## Auswahl des nächsten Vorschlags

Minimax über einen Zug: Für jeden der 6.720 Codes, auch für bereits ausgeschlossene, werden die Kandidaten nach der möglichen Bewertung gruppiert. Gewählt wird in dieser Reihenfolge:

1. kleinste größte Gruppe,
2. kleinste erwartete Restmenge,
3. ein Code, der selbst noch Kandidat ist,
4. kleinste Folge von Farb-IDs, damit das Ergebnis reproduzierbar ist.

Abkürzungen: Der erste Vorschlag steht fest, weil alle Codes durch Umbenennen der Farben und Vertauschen der Positionen gleichwertig sind. Bei höchstens zwei Kandidaten wird direkt geraten.

**Warum das Verfahren endet:** Bei mehr als einem Kandidaten trennt der Vorschlag eines Kandidaten mindestens diesen einen vom Rest ab. Die größte Gruppe des gewählten Vorschlags ist nie größer, die Menge schrumpft also mit jeder korrekten Bewertung.

Die Suche läuft in einem Web Worker, damit die Oberfläche bedienbar bleibt. Jede Berechnung trägt eine Kennung; Antworten auf überholte Anfragen, etwa nach einem Neustart, werden ignoriert.

## Grenzen

Das Verfahren blickt nur einen Zug voraus. Es ist keine nachgewiesen optimale Strategie; ob ein anderes Verfahren im Mittel oder im schlechtesten Fall weniger Versuche braucht, wurde nicht untersucht.
