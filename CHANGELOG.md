# Änderungen

## 0.1.0 (noch nicht veröffentlicht)

Erste Version des Farbcode-Lösers.

- Findet jeden Code aus fünf verschiedenen von acht Farben in höchstens sieben Versuchen, im Mittel in 5,23 (alle 6.720 Codes geprüft).
- Zeigt auf Wunsch deinen eigenen Code während der Runde oben an, ein- und ausblendbar. Der Löser verwendet ihn nicht.
- Zeigt nach jeder Bewertung, wie viele Codes noch möglich sind.
- Erkennt unmögliche und widersprüchliche Bewertungen und erklärt, was zu tun ist.
- Frühere Bewertungen lassen sich im Verlauf ändern.
- Läuft als einzelne HTML-Datei ohne Installation, auf Desktop und Mobilgeräten, auch nur mit der Tastatur.
- Helles und dunkles Erscheinungsbild, wahlweise nach Systemeinstellung (#17).
- Farben Rot, Gelb, Grün, Blau, Violett, Braun, Weiß und Grau, auf Wunsch mit Symbolen (#17).
- Statusbereich mit Versuch, möglichen und ausgeschlossenen Codes; Bewertung über Plus und Minus; Verlauf mit dem neuesten Zug oben (#17).
- Als macOS-App im `.dmg` für Apple Silicon und Intel (ab macOS 14).
- Als Windows-App im `.msi` für Windows 11, Installation ohne Administratorrechte.

Bekannte Grenzen:

- Eine laufende Runde geht beim Neuladen der Seite verloren.
- Die macOS-App ist ad hoc signiert und nicht von Apple notarisiert. Beim ersten Start muss sie in den Systemeinstellungen freigegeben werden.
- Das Windows-Paket ist nicht signiert, SmartScreen kann beim Installieren warnen.
- Im Browser automatisiert getestet nur mit Google Chrome.
- Die Strategie blickt einen Zug voraus und ist nicht als optimal nachgewiesen.
