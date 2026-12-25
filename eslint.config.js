import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', 'dist-macos/', 'dist-windows/', 'macos/', 'test-results/', 'playwright-report/'] },
  js.configs.recommended,
  tseslint.configs.strict,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  {
    // Indexzugriffe in der heißen Schleife sind durch die Konstruktion gesichert.
    rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
  },
  {
    files: ['src/core/**', 'src/game/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['**/ui/**', '**/tests/**'] }],
    },
  },
);
