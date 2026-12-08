import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'test-results', 'playwright-report']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
  },
  {
    // Config files and e2e run in Node, not the browser.
    files: ['*.config.{js,ts}', 'e2e/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
  {
    // Module boundary (ADR-0002): core is pure TypeScript — no React, DOM-facing UI or storage.
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: 'src/core must stay pure: no React.' },
            { name: 'react-dom', message: 'src/core must stay pure: no React.' },
          ],
          patterns: [
            { group: ['react/*', 'react-dom/*'], message: 'src/core must stay pure: no React.' },
            {
              group: ['**/ui', '**/ui/**', '**/storage', '**/storage/**'],
              message: 'src/core must not import from src/ui or src/storage.',
            },
          ],
        },
      ],
    },
  },
  prettier,
]);
