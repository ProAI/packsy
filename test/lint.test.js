const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createPackage } = require('./helpers');

// Lints the files and returns the reported rules per file.
function lint(t, files, pkg) {
  const fixture = createPackage(t, files, pkg);
  const { status, output } = fixture.packsy('lint', '--format', 'json', '.');
  const start = output.indexOf('[{');

  assert.notEqual(start, -1, output);

  const results = JSON.parse(output.slice(start, output.lastIndexOf('}]') + 2));
  const rules = {};

  for (const file of Object.keys(files)) {
    const result = results.find(
      ({ filePath }) => filePath === fixture.path(file),
    );
    rules[file] = result?.messages.map((m) => m.ruleId ?? m.message);
  }

  return { status, rules };
}

test('packsy lint accepts valid files', (t) => {
  const { status, rules } = lint(
    t,
    {
      'src/index.js': "export { default } from './Hello';\n",
      'src/Hello.jsx':
        "import React from 'react';\n\nexport default function Hello() {\n  return <p>Hello</p>;\n}\n",
      'src/types.ts':
        "export type A = { a: string };\nexport const a: A = { a: 'a' };\n",
      'src/index.test.js': "test('a', () => expect(1).toBe(1));\n",
      'node_modules/react/package.json':
        '{ "name": "react", "version": "19.0.0", "main": "index.js" }\n',
      'node_modules/react/index.js': 'module.exports = {};\n',
    },
    { peerDependencies: { react: '*' } },
  );

  assert.equal(status, 0);
  assert.deepEqual(rules['src/index.js'], []);
  assert.deepEqual(rules['src/Hello.jsx'], []);
  assert.deepEqual(rules['src/types.ts'], []);
  assert.deepEqual(rules['src/index.test.js'], []);
});

test('packsy lint reports problems of all plugins', (t) => {
  const { status, rules } = lint(t, {
    'src/base.js': 'var a = 1;\nexport default a == 2;\n',
    'src/globals.js': "test('a', () => {});\n",
    'src/imports.js': "import a from './missing';\n\nexport default a;\n",
    'src/react.jsx':
      'export const A = ({ a }) => a.map(() => <img src="a.png" />);\n',
    'src/hooks.js':
      'export function useA(a) {\n  if (a) {\n    useB();\n  }\n}\n\nfunction useB() {}\n',
    'src/types.ts': 'const unused: any = 1;\n',
  });

  assert.equal(status, 1);
  assert.deepEqual(rules['src/base.js'], ['no-var', 'eqeqeq']);
  assert.deepEqual(rules['src/globals.js'], ['no-undef']);
  assert.deepEqual(rules['src/imports.js'], ['import-x/no-unresolved']);
  assert.deepEqual(rules['src/react.jsx'].sort(), [
    'jsx-a11y/alt-text',
    'react/jsx-key',
    'react/react-in-jsx-scope',
  ]);
  assert.deepEqual(rules['src/hooks.js'], ['react-hooks/rules-of-hooks']);
  assert.deepEqual(rules['src/types.ts'].sort(), [
    '@typescript-eslint/no-explicit-any',
    '@typescript-eslint/no-unused-vars',
  ]);
});

test('packsy lint ignores the output directories', (t) => {
  const { status, rules } = lint(t, {
    'src/index.js': 'export default 1;\n',
    'dist/index.js': 'var a = 1;\n',
    'lib/index.js': 'var a = 1;\n',
  });

  assert.equal(status, 0);
  assert.deepEqual(rules, {
    'src/index.js': [],
    'dist/index.js': undefined,
    'lib/index.js': undefined,
  });
});

test('packsy lint lints all files by default', (t) => {
  const { status, output } = createPackage(t, {
    'src/index.js': 'var a = 1;\n',
  }).packsy('lint');

  assert.equal(status, 1);
  assert.match(output, /no-var/);
});
