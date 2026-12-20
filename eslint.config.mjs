// ESLint 9 flat config for the Tazkarty SUT (activity B, static analysis).
// Lives at the repository root because ESLint 9 will not lint files outside the
// config file's directory. Run:  npx eslint backend Frontend/tazkarty-frontend/src
import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: [
      '**/node_modules/**', '**/dist/**', '**/dist-dev/**', '**/.angular/**',
      'backend/uploads/**', 'testing/**', '**/*.spec.ts',
    ],
  },
  {
    files: ['backend/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.node } },
    rules: { ...js.configs.recommended.rules, 'no-unused-vars': ['warn', { args: 'none' }] },
  },
];
