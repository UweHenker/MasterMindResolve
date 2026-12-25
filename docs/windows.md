# Windows-App

## Voraussetzungen

- Windows 11. Das Paket ist für x64 gebaut; Windows 11 auf ARM führt es per Emulation aus.
- Keine Administratorrechte, keine Internetverbindung. .NET Framework 4.8 und die WebView2-Laufzeit gehören zu Windows 11.

## Installieren und starten

1. `Farbcode-Loeser-<Version>-x64.msi` doppelklicken. Es erscheint nur kurz ein Fortschrittsfenster, danach ist die App installiert.
2. „Farbcode-Löser“ im Startmenü öffnen.

**SmartScreen:** Das Paket ist nicht signiert. Nach dem Herunterladen kann Windows melden, der Computer sei geschützt worden. Wenn du der Quelle vertraust: **Weitere Informationen > Trotzdem ausführen**. SmartScreen insgesamt abzuschalten ist dafür nicht nötig. Auf Geräten mit aktivem Smart App Control lässt sich unsignierte Software gar nicht freigeben; dort hilft die Browser-Version.

**Upgrade:** Neues `.msi` genauso ausführen, es ersetzt die alte Version. Die Einstellungen bleiben erhalten.

**Deinstallieren:** *Einstellungen > Apps > Installierte Apps > Farbcode-Löser*. Erscheinungsbild und Symboloption bleiben in `%LocalAppData%\Farbcode-Loeser` zurück; den Ordner kannst du danach löschen.

**Ohne Rückfragen, etwa per Skript:**

```bash
msiexec /i Farbcode-Loeser-0.1.0-x64.msi /qn
```

Die App liegt in `%LocalAppData%\Programs\Farbcode-Loeser`, nur für den angemeldeten Benutzer.

## Technik

Wie auf dem [Mac](macos.md) zeigt eine kleine native Hülle den unveränderten Web-Build, hier [`windows/Program.cs`](../windows/Program.cs) mit WinForms und WebView2. Beide Laufzeiten bringt Windows 11 mit, das Paket bleibt dadurch klein. Das `.msi` baut WiX 5; neuere Versionen stehen unter zusätzlichen Bedingungen (Open Source Maintenance Fee).

## Bauen

Benötigt Windows und das .NET SDK ab Version 8. WebView2-Bibliothek und WiX lädt NuGet beim ersten Bau.

```bash
npm ci
npm run build:windows
```

Das Ergebnis liegt in `dist-windows/`. Die Versionsnummer stammt aus `package.json`.

`windows/test-package.ps1` installiert das Paket, spielt eine Runde in der installierten App, prüft, ob Gespeichertes einen Neustart übersteht, und deinstalliert wieder. Eine vorhandene Installation wird dabei ersetzt und entfernt.

```bash
pwsh windows/test-package.ps1 dist-windows/Farbcode-Loeser-0.1.0-x64.msi
```

Die CI führt beides bei jedem Pull Request aus, die Prüfung unter Windows Server und Windows 11 (ARM), und stellt das `.msi` als Artefakt `farbcode-loeser-windows` bereit.

## Signatur

**Stand: nicht signiert.** Für eine Installation ohne Warnung fehlt ein Code-Signing-Zertifikat oder ein Dienst wie Azure Artifact Signing. Signiert werden müssten `Farbcode-Loeser.exe` und das `.msi`.

Das App-Icon `windows/app.ico` zeigt dasselbe Motiv wie `macos/make-icon.swift`, ist aber eine fertige Datei und muss bei Änderungen dort von Hand nachgezogen werden.
