# Änderungen

## 0.1.0 (noch nicht veröffentlicht)

Erste Version des Farbcode-Lösers.

- Findet jeden Code aus fünf verschiedenen von acht Farben in höchstens sieben Versuchen, im Mittel in 5,23 (alle 6.720 Codes geprüft).
- Zeigt auf Wunsch deinen eigenen Code während der Runde in der obersten Zeile. Der Löser verwendet ihn nicht.
- Zeigt nach jeder Bewertung, wie viele Codes noch möglich sind.
- Erkennt unmögliche und widersprüchliche Bewertungen und erklärt, was zu tun ist.
- Frühere Bewertungen lassen sich im Verlauf ändern.
- Läuft als einzelne HTML-Datei ohne Installation, auf Desktop und Mobilgeräten, auch nur mit der Tastatur.
- Als macOS-App im `.dmg` für Apple Silicon und Intel (ab macOS 14).

Bekannte Grenzen:

- Eine laufende Runde geht beim Neuladen der Seite verloren.
- Die macOS-App ist ad hoc signiert und nicht von Apple notarisiert. Beim ersten Start muss sie in den Systemeinstellungen freigegeben werden.
- Im Browser automatisiert getestet nur mit Google Chrome.
- Die Strategie blickt einen Zug voraus und ist nicht als optimal nachgewiesen.
