import js from '@eslint/js';
import globals from 'globals';

const browser = { ...globals.browser, chrome: 'readonly' };
export default [
  js.configs.recommended,
  {
    files: ['extension/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        ...browser, TubeSchedule: 'readonly',
        TubeImport: 'readonly', TubeCalendar: 'readonly', TubePages: 'readonly',
      },
    },
  },
  { files: ['extension/schedule.js', 'extension/pages.js', 'extension/import.js'], languageOptions: { globals: { module: 'readonly', require: 'readonly' } } },
  { files: ['tests/*.test.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
  { files: ['scripts/*.mjs'], languageOptions: { globals: globals.nodeBuiltin } },
  { files: ['tests/e2e.mjs'], languageOptions: { globals: { ...globals.nodeBuiltin, ...browser } } },
];
