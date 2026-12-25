import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  // Relativer Pfad und eine einzige HTML-Datei: Der Build läuft auf jedem
  // Webserver und auch per Doppelklick ohne Server.
  base: './',
  plugins: [viteSingleFile()],
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
