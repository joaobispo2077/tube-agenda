import js from '@eslint/js';
import globals from 'globals';

const browser = { ...globals.browser, chrome: 'readonly' };
export default [
  js.configs.recommended,
  {
    files: ['extension/*.js', 'tests/fixture.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        ...browser, TubeFixtureURL: 'readonly', TubeSchedule: 'readonly',
        TubeStudio: 'readonly', TubeCalendar: 'readonly', TubePages: 'readonly',
      },
    },
  },
  { files: ['extension/schedule.js'], languageOptions: { globals: { module: 'readonly' } } },
  { files: ['tests/*.test.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
  { files: ['scripts/*.mjs'], languageOptions: { globals: globals.nodeBuiltin } },
  { files: ['tests/e2e.mjs'], languageOptions: { globals: { ...globals.nodeBuiltin, ...browser } } },
];
