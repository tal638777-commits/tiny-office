import js from '@eslint/js';
import typescriptEslint from 'typescript-eslint';
import reactPlugin from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

const reactHooksRules = reactPlugin.configs.recommended.rules;

const config = [
  { ignores: ['dist/', 'node_modules/', 'android/', '.gradle/'] },
  js.configs.recommended,
  ...typescriptEslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: { browser: true, es2020: true },
      parser: typescriptEslint.parser,
      parserOptions: { ecmaVersion: 2020, sourceType: 'module' },
    },
    settings: { react: { version: '19' } },
    plugins: {
      'react-hooks': reactPlugin,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooksRules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      'react/no-unescaped-entities': 'off',
    },
  },
];

export default config;
