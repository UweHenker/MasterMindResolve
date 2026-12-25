# Abnahme V1

## Automatisch geprüft

Stand 25.12.2026, macOS (Apple M1 Max), Node 22.23.5, Google Chrome: Lint, Typprüfung, Produktionsbuild, 58 Unit-Tests und 20 Browsertests (10 Abläufe, je Desktop und Mobilansicht) erfolgreich. Der Benchmark löst 6.720 von 6.720 Codes.

| Anforderung aus dem Epic (#1) | Nachweis |
|---|---|
| Jeder zulässige Geheimcode ist lösbar | `npm run benchmark` |
| Fünf schwarze Steine bestätigen die Lösung | `session.test.ts`, Browsertest „spielt eine ganze Runde“ |
| Widersprüche werden erkannt und sind korrigierbar | `candidates.test.ts`, `session.test.ts`, Browsertest „meldet Widersprüche“ |
| Verlauf, Restkandidaten, Neustart | Browsertests „ganze Runde“ und „fragt vor dem Neustart nach“ |
| Desktop, Mobilansicht, Tastatur, Barrierefreiheit | Browsertests „allein mit der Tastatur“ und „barrierearm“ (axe) |
| Der Löser kennt den Geheimcode nicht; die Eingabe ist nur Merkhilfe (#15) | Spielzustand in `src/game/session.ts` hat kein Feld dafür, Browsertest „zeigt den eigenen Code“ |
| Algorithmus, Oberfläche und Tests dokumentiert | README, `docs/` |
| Tatsächliche Versuche für alle Codes ausgewiesen | [Benchmark](benchmark.md) |

### Windows-Paket

Stand 25.12.2026, CI unter Windows Server und Windows 11 (ARM, x64-Emulation): `windows/test-package.ps1` installiert das `.msi`, spielt eine Runde mit Korrektur, findet Gespeichertes nach einem Neustart wieder und deinstalliert; App und Startmenüeintrag sind danach weg. Nicht geprüft: Aussehen des Fensters, SmartScreen und ein Windows-11-PC mit x64-Prozessor.

### Redesign (#17)

Stand 25.12.2026, Linux, Node 22.24.0, Chromium: Lint, Typprüfung, Produktionsbuild, 75 Unit-Tests und 26 Browsertests (13 Abläufe, je Desktop und Mobilansicht) erfolgreich, Benchmark unverändert. Der macOS-Smoke-Test lief nur als Skript in Chromium; die App selbst baut und prüft die CI. Der Prototyp lag bei der Umsetzung nicht vor, Grundlage war die Beschreibung in #17.

| Anforderung | Nachweis |
|---|---|
| Farbwerte, Symbole, Lesbarkeit | `colors.test.ts` |
| Hell, Dunkel, System und Symbole, dauerhaft gespeichert | `preferences.test.ts`, Browsertests „merkt sich“ und „ohne lokalen Speicher“ |
| Statusbereich, Verlauf, Code ausblenden | Browsertest „blendet den eigenen Code aus“ |
| Beide Erscheinungsbilder barrierearm, kein seitliches Überlaufen | Browsertest „barrierearm“ (axe) |

## Manuell durch einen Menschen (offen)

- [ ] `dist/index.html` per Doppelklick öffnen und eine Runde mit eigenem Code bis zur Lösung spielen.
- [ ] Einen Zug absichtlich falsch bewerten, später im Verlauf ändern und die Runde lösen.
- [ ] Auf einem echten Smartphone spielen.
- [ ] In Safari und Firefox öffnen (automatisiert nur in Chrome geprüft).
- [ ] macOS-App aus dem heruntergeladenen `.dmg` in „Programme“ installieren, wie in der [Anleitung](macos.md) freigeben und ohne Internetverbindung eine Runde spielen.
- [ ] Oberfläche mit dem Prototyp aus #17 vergleichen.
- [ ] Windows-App aus dem heruntergeladenen `.msi` auf einem Windows-11-PC installieren (siehe [Anleitung](windows.md)), eine Runde spielen, Aussehen und Skalierung prüfen, deinstallieren.
- [ ] In der macOS-App Dunkel und Symbole einschalten, App beenden und neu starten: Beides muss erhalten bleiben.
- [ ] Prüfen, ob alle acht Farben gut unterscheidbar sind.

## Release v0.1.0 (vorbereitet, nicht veröffentlicht)

1. Manuelle Abnahme abschließen, Datum im [CHANGELOG](../CHANGELOG.md) eintragen und den Stand auf `main` bringen.
2. Warten, bis die CI auf `main` grün ist.
3. Auf `main` den Tag setzen und pushen:

```bash
git tag v0.1.0 && git push origin v0.1.0
```

4. Der Workflow „Release“ baut Web-Version, macOS-App und Windows-Paket und legt damit einen **Entwurf** unter GitHub Releases an. Entwurf prüfen und dort veröffentlichen.
