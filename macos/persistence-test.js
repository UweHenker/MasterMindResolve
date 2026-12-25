// Zweimal nacheinander mit --smoke-test ausführen: Der erste Lauf legt einen
// Wert ab, der zweite muss ihn finden. Eigener Schlüssel, damit die echten
// Einstellungen unberührt bleiben.
const key = 'farbcode-loeser.test';
const found = localStorage.getItem(key) !== null;
if (found) localStorage.removeItem(key);
else localStorage.setItem(key, 'ja');
// WebKit schreibt verzögert auf die Platte.
await new Promise((resolve) => setTimeout(resolve, 3000));
return found ? 'Speicher gefunden' : 'Speicher angelegt';
