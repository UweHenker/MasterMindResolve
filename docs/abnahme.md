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

## Manuell durch einen Menschen (offen)

- [ ] `dist/index.html` per Doppelklick öffnen und eine Runde mit eigenem Code bis zur Lösung spielen.
- [ ] Einen Zug absichtlich falsch bewerten, später im Verlauf ändern und die Runde lösen.
- [ ] Auf einem echten Smartphone spielen.
- [ ] In Safari und Firefox öffnen (automatisiert nur in Chrome geprüft).
- [ ] macOS-App aus dem heruntergeladenen `.dmg` in „Programme“ installieren, wie in der [Anleitung](macos.md) freigeben und ohne Internetverbindung eine Runde spielen.
- [ ] Prüfen, ob alle acht Farben gut unterscheidbar sind.

## Release v0.1.0 (vorbereitet, nicht veröffentlicht)

1. Manuelle Abnahme abschließen, Datum im [CHANGELOG](../CHANGELOG.md) eintragen und den Stand auf `main` bringen.
2. Warten, bis die CI auf `main` grün ist.
3. Auf `main` den Tag setzen und pushen:

```bash
git tag v0.1.0 && git push origin v0.1.0
```

4. Der Workflow „Release“ baut Web-Version und macOS-App und legt damit einen **Entwurf** unter GitHub Releases an. Entwurf prüfen und dort veröffentlichen.
