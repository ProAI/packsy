const { fixupPluginRules } = require('@eslint/compat');
const js = require('@eslint/js');
const typescriptPlugin = require('@typescript-eslint/eslint-plugin');
const importPlugin = require('eslint-plugin-import-x');
const jsxA11yPlugin = require('eslint-plugin-jsx-a11y');
const reactPlugin = require('eslint-plugin-react');
const reactHooksPlugin = require('eslint-plugin-react-hooks');
const globals = require('globals');

const unusedVarsOptions = { ignoreRestSiblings: true, caughtErrors: 'none' };

module.exports = [
  {
    name: 'packsy/ignores',
    // output directories of packsy build and packsy dev
    ignores: ['dist/**', 'lib/**'],
  },
  {
    name: 'packsy/base',
    files: ['**/*.{js,mjs,cjs,jsx,ts,tsx}'],
    plugins: {
      'import-x': importPlugin,
      // these plugins still use APIs that were removed in ESLint 10
      'jsx-a11y': fixupPluginRules(jsxA11yPlugin),
      react: fixupPluginRules(reactPlugin),
      'react-hooks': reactHooksPlugin,
    },
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    rules: {
      ...js.configs.recommended.rules,
      ...importPlugin.flatConfigs.recommended.rules,
      ...jsxA11yPlugin.flatConfigs.recommended.rules,
      ...reactPlugin.configs.flat.recommended.rules,

      // eslint
      'array-callback-return': ['error', { allowImplicit: true }],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-eval': 'error',
      'no-template-curly-in-string': 'error',
      'no-unused-vars': ['error', unusedVarsOptions],
      'no-var': 'error',
      'prefer-const': 'error',

      // import
      'import-x/no-extraneous-dependencies': 'error',

      // jsx-a11y
      'jsx-a11y/anchor-is-valid': 'off',

      // react
      'react/prop-types': 'off', // deprecated
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
    settings: {
      react: {
        version: 'detect',
      },
      'import-x/ignore': [
        'node_modules',
        '\\.(coffee|scss|css|less|hbs|svg|json)$',
      ],
      'import-x/resolver-next': [
        importPlugin.createNodeResolver({
          extensions: ['.js', '.jsx', '.d.ts', '.ts', '.tsx'],
        }),
      ],
    },
  },
  {
    name: 'packsy/tests',
    // replaces the /* eslint-env jest */ comments, which ESLint 10 rejects
    files: [
      '**/*.{test,spec}.{js,mjs,cjs,jsx,ts,tsx}',
      '**/__tests__/**/*.{js,mjs,cjs,jsx,ts,tsx}',
    ],
    languageOptions: {
      globals: globals.jest,
    },
  },
  ...typescriptPlugin.configs['flat/recommended'].map((config) => ({
    ...config,
    files: ['**/*.{ts,tsx}'],
  })),
  {
    name: 'packsy/typescript',
    files: ['**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', unusedVarsOptions],

      // already checked by TypeScript
      'import-x/default': 'off',
      'import-x/named': 'off',
      'import-x/namespace': 'off',
      'import-x/no-named-as-default-member': 'off',
    },
  },
];
