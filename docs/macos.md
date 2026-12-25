# macOS-App

## Voraussetzungen

- macOS 14 oder neuer. Getestet ist die App bisher nur unter macOS 26.
- Apple Silicon oder Intel; das Paket enthält beide Varianten. Die Intel-Variante ist nur über Rosetta getestet, nicht auf einem Intel-Mac.
- Keine Internetverbindung und keine weiteren Programme nötig.

## Installieren und starten

1. `Farbcode-Loeser-<Version>-universal.dmg` öffnen.
2. „Farbcode-Löser“ auf „Programme“ ziehen und das Abbild auswerfen.
3. Die App aus „Programme“, über Launchpad oder Spotlight starten.

**Beim ersten Start** meldet macOS, dass die App nicht überprüft werden konnte, weil sie noch nicht von Apple notarisiert ist. Wenn du der Quelle vertraust: Meldung schließen, *Systemeinstellungen > Datenschutz & Sicherheit* öffnen und bei Farbcode-Löser **Dennoch öffnen** wählen. Das gilt nur für diese App. Gatekeeper insgesamt abzuschalten ist dafür nicht nötig und nicht zu empfehlen.

**Upgrade:** App beenden, neue Version genauso nach „Programme“ ziehen und „Ersetzen“ wählen. Die installierte Version steht unter *Farbcode-Löser > Über Farbcode-Löser*. Ohne Notarisierung kann die Freigabe erneut nötig sein.

**Deinstallieren:** App beenden und aus „Programme“ in den Papierkorb legen. Spielstände speichert sie nicht. Auf dem Mac bleiben die Fensterposition in `~/Library/Preferences/io.github.uwehenker.farbcode-loeser.plist` und die Einstellungen (Erscheinungsbild, Symbole) in den WebKit-Daten der App unter `~/Library/WebKit/io.github.uwehenker.farbcode-loeser`.

## Technik: native Hülle statt Tauri oder Electron

| | Native Hülle (gewählt) | Tauri | Electron |
|---|---|---|---|
| Anzeige | WebKit des Systems | WebKit des Systems | mitgeliefertes Chromium |
| Zusätzliche Werkzeuge | keine, nur Apples Command Line Tools | Rust und Tauri-CLI | npm-Pakete für Electron und Paketierung |
| Paketgröße | rund 0,1 MB als `.dmg` (gemessen) | wenige MB | über 100 MB |
| Andere Plattformen | nein | Windows, Linux | Windows, Linux |

Die Größen für Tauri und Electron sind Erfahrungswerte, nicht mit diesem Projekt gemessen.

Die App braucht nur ein Fenster für eine fertige HTML-Datei. Dafür genügt eine Swift-Datei, [`macos/main.swift`](../macos/main.swift). Tauri oder Electron würden sich lohnen, wenn weitere Plattformen dazukommen sollen; für Windows genügt eine [ebenso kleine Hülle](windows.md). Oberfläche und Löser sind unverändert der Web-Build, die Browser-Version bleibt davon unberührt.

## Bauen

```bash
npm ci
npm run build:macos
```

Das Ergebnis liegt in `dist-macos/`. Die Versionsnummer stammt aus `package.json`.

Der Smoke-Test spielt in der gebauten App eine Runde mit Korrektur und Neustart:

```bash
"dist-macos/Farbcode-Löser.app/Contents/MacOS/farbcode-loeser" --smoke-test macos/smoke-test.js
```

Ob Einstellungen einen Neustart der App überstehen, prüft `macos/persistence-test.js`: zweimal nacheinander auf dieselbe Weise ausführen, der zweite Lauf meldet „Speicher gefunden“.

Die CI führt all das bei jedem Pull Request aus und stellt das `.dmg` als Artefakt `farbcode-loeser-macos` bereit. Bei einem Tag `v*` legt der Workflow „Release“ einen Release-Entwurf an.

## Signatur und Notarisierung

**Stand: ad hoc signiert, nicht notarisiert.** Für eine Verteilung ohne Warnung beim ersten Start fehlen:

1. eine kostenpflichtige Mitgliedschaft im Apple Developer Program,
2. ein Zertifikat „Developer ID Application“ im Schlüsselbund,
3. ein Notarisierungsprofil, einmalig anzulegen mit `xcrun notarytool store-credentials farbcode-loeser`.

Das Build-Skript ist darauf vorbereitet, dieser Weg ist mangels Zertifikat aber noch nicht getestet:

```bash
CODESIGN_IDENTITY="Developer ID Application: NAME (TEAMID)" NOTARY_PROFILE=farbcode-loeser npm run build:macos
```

Der Release-Workflow müsste dafür zusätzlich Zertifikat und Zugangsdaten aus GitHub-Secrets laden.
