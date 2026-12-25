# Farbcode-Löser

Du denkst dir einen geheimen Code aus fünf verschiedenen von acht Farben aus. Das Programm schlägt Codes vor, du bewertest sie mit schwarzen und weißen Steinen, und es findet deinen Code in höchstens sieben Versuchen, im Mittel in 5,2.

Die App läuft im Browser oder als App für macOS und Windows, ohne Konto und ohne Server. Deinen Code kannst du als Merkhilfe eintragen, dann steht er während der Runde immer oben und lässt sich ausblenden. Das ist freiwillig: Die Vorschläge richten sich allein nach deinen Bewertungen.

## Starten

**macOS-App:** `Farbcode-Loeser-<Version>-universal.dmg` aus dem Release öffnen und die App in den Ordner „Programme“ ziehen. Läuft ab macOS 14 auf Apple Silicon und Intel. Die App ist noch nicht von Apple notarisiert; was beim ersten Start zu tun ist, steht in der [Anleitung für macOS](docs/macos.md).

**Windows-App:** `Farbcode-Loeser-<Version>-x64.msi` aus dem Release doppelklicken, danach steht „Farbcode-Löser“ im Startmenü. Für Windows 11, ohne Administratorrechte. Das Paket ist nicht signiert; was bei einer Warnung zu tun ist, steht in der [Anleitung für Windows](docs/windows.md).

**Im Browser:** `index.html` aus dem Release (oder aus dem CI-Artefakt `farbcode-loeser`) herunterladen und im Browser öffnen. Alles steckt in dieser einen Datei.

**Aus dem Quellcode:** Benötigt Node.js 22 (ab 22.22.2) oder 24 (ab 24.15).

```bash
npm ci
npm run dev
```

Danach die angezeigte Adresse öffnen, normalerweise http://localhost:5173.

## Regeln

- Ein Code besteht aus fünf **verschiedenen** Farben in fester Reihenfolge. Zur Wahl stehen Rot, Gelb, Grün, Blau, Violett, Braun, Weiß und Grau. Das ergibt 8 × 7 × 6 × 5 × 4 = 6.720 Codes.
- **Schwarz:** Anzahl der Farben, die an der richtigen Position stehen.
- **Weiß:** Anzahl der Farben, die im Code vorkommen, aber an einer anderen Position.
- Jede Farbe zählt nur einmal. Bei 5 Schwarz ist der Code gefunden.

### Beispielrunde

Geheimer Code: Weiß, Grün, Rot, Grau, Blau.

| Zug | Vorschlag | Schwarz | Weiß | Noch möglich |
|---:|---|---:|---:|---:|
| 1 | Rot, Gelb, Grün, Blau, Violett | 0 | 3 | 1.920 |
| 2 | Gelb, Rot, Blau, Braun, Weiß | 0 | 3 | 462 |
| 3 | Violett, Grau, Rot, Gelb, Blau | 2 | 1 | 34 |
| 4 | Grau, Grün, Braun, Gelb, Rot | 1 | 2 | 4 |
| 5 | Grün, Weiß, Grau, Gelb, Blau | 1 | 3 | 1 |
| 6 | Weiß, Grün, Rot, Grau, Blau | 5 | 0 | 1 |

In Zug 1 kommen Rot, Grün und Blau im Code vor, aber jeweils an anderer Stelle: 0 Schwarz, 3 Weiß.

### Falsch bewertet?

- Vor dem Bestätigen kannst du beide Zahlen beliebig ändern. Die App zeigt, wie viele Codes danach übrig bleiben.
- Einen bestätigten Zug änderst du im Verlauf mit **Ändern**. Spätere Züge beruhen auf der alten Bewertung und werden dabei verworfen.
- Passt eine Bewertung zu keinem Code mehr, lehnt die App sie ab und lässt den Verlauf unverändert. Der Fehler kann auch in einem früheren Zug stecken.

## Darstellung

Das Erscheinungsbild folgt dem System und lässt sich in der Kopfzeile oder unter **Einstellungen** fest auf Hell oder Dunkel stellen. Dort schaltest du auch Symbole auf den Farben ein: Rot ★, Gelb ▲, Grün ■, Blau ◆, Violett ♥, Braun +, Weiß ●, Grau ×. Ohne Symbole tragen kleine Felder ein Kürzel wie „Ro“, bei großen steht der Farbname dabei.

Beide Einstellungen speichert der Browser oder die App lokal auf deinem Gerät. Ist der Speicher gesperrt, gelten sie bis zum Neuladen.

## Entwicklung

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Typprüfung und Produktionsbuild nach `dist/index.html` |
| `npm run preview` | Produktionsbuild lokal ansehen |
| `npm test` | Unit-Tests |
| `npm run test:e2e` | Browsertests am Produktionsbuild, benötigt Google Chrome |
| `npm run lint` | ESLint |
| `npm run build:macos` | macOS-App und `.dmg` nach `dist-macos/`, benötigt macOS mit Xcode Command Line Tools |
| `npm run build:windows` | Windows-App und `.msi` nach `dist-windows/`, benötigt Windows mit .NET SDK ab Version 8 |
| `npm run benchmark` | Löst alle 6.720 Codes mit beiden Strategien (unter einer Minute) |

- [Architektur und Algorithmus](docs/architektur.md)
- [macOS-App: Installation, Build, Signatur](docs/macos.md)
- [Windows-App: Installation, Build, Signatur](docs/windows.md)
- [Benchmark-Ergebnisse](docs/benchmark.md)
- [Abnahme V1](docs/abnahme.md)
- [Änderungen je Version](CHANGELOG.md)

## Nicht in V1

Als Ideen für spätere Versionen zurückgestellt: Codes mit doppelten Farben, andere Positions- oder Farbzahlen, Speichern einer Runde über das Neuladen hinaus, Mehrspieler- oder Online-Modus.
