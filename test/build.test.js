const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');
const { createPackage } = require('./helpers');

const files = {
  'src/index.js': `import peer from 'some-peer';
import dep from 'some-dep';
import data from './data.json';
import Hello from './Hello';

export { Hello };
export const env = process.env.NODE_ENV;
export const values = () => [...[peer, dep, data.value]];
`,
  'src/Hello.js': `import React from 'react';

export default function Hello({ name }) {
  return <p className="hello">{name}</p>;
}
`,
  'src/data.json': '{ "value": "json" }\n',
  'node_modules/some-dep/package.json':
    '{ "name": "some-dep", "version": "1.0.0", "main": "index.js" }\n',
  'node_modules/some-dep/index.js': "module.exports = 'bundled-dep';\n",
};

const pkg = {
  dependencies: { 'some-dep': '^1.0.0' },
  peerDependencies: { react: '*', 'some-peer': '*' },
};

const React = {
  createElement: (type, props, ...children) => ({ type, props, children }),
};

// Runs a bundle as CommonJS module and returns its exports and required modules.
function load(code, modules) {
  const module = { exports: {} };
  const required = [];
  const require = (id) => {
    required.push(id);
    assert.ok(id in modules, `unexpected require of "${id}"`);

    return modules[id];
  };

  vm.runInThisContext(`(function (module, exports, require) {${code}\n})`)(
    module,
    module.exports,
    require,
  );

  return { exports: module.exports, required: required.sort() };
}

test('packsy build', async (t) => {
  const fixture = createPackage(
    t,
    { ...files, 'dist/stale.js': 'stale\n' },
    pkg,
  );
  const { status, output } = fixture.packsy('build');

  assert.equal(status, 0, output);

  await t.test('clears dist and creates all bundles', () => {
    assert.deepEqual(fs.readdirSync(fixture.path('dist')).sort(), [
      'fixture.cjs.js',
      'fixture.esm.js',
      'fixture.umd.js',
      'fixture.umd.min.js',
    ]);
  });

  await t.test('keeps all dependencies external in the cjs bundle', () => {
    const bundle = load(fixture.read('dist/fixture.cjs.js'), {
      react: React,
      'some-peer': 'peer',
      'some-dep': 'external-dep',
    });

    assert.deepEqual(bundle.required, ['react', 'some-dep', 'some-peer']);
    assert.deepEqual(bundle.exports.values(), ['peer', 'external-dep', 'json']);
    assert.deepEqual(bundle.exports.Hello({ name: 'you' }), {
      type: 'p',
      props: { className: 'hello' },
      children: ['you'],
    });
  });

  await t.test('keeps all dependencies external in the esm bundle', () => {
    const code = fixture.read('dist/fixture.esm.js');
    const imports = [...code.matchAll(/^import .* from '(.*)';$/gm)];

    assert.deepEqual(imports.map(([, id]) => id).sort(), [
      'react',
      'some-dep',
      'some-peer',
    ]);
    assert.match(code, /^export \{.*\};$/m);
  });

  for (const [file, env] of [
    ['fixture.umd.js', 'development'],
    ['fixture.umd.min.js', 'production'],
  ]) {
    await t.test(`only keeps peer dependencies external in ${file}`, () => {
      const code = fixture.read(`dist/${file}`);
      const bundle = load(code, { react: React, 'some-peer': 'peer' });

      assert.deepEqual(bundle.required, ['react', 'some-peer']);
      assert.deepEqual(bundle.exports.values(), [
        'peer',
        'bundled-dep',
        'json',
      ]);
      assert.equal(bundle.exports.env, env);
      assert.doesNotMatch(code, /process\.env/);
    });
  }

  await t.test('exposes the umd bundle as global', () => {
    const context = vm.createContext({ React, SomePeer: 'peer' });
    vm.runInContext(fixture.read('dist/fixture.umd.js'), context);

    assert.equal(vm.runInContext('fixture.values()[0]', context), 'peer');
  });

  await t.test('minifies the umd.min bundle', () => {
    const code = fixture.read('dist/fixture.umd.min.js');

    assert.equal(code.trim().split('\n').length, 1);
    assert.ok(code.length < fixture.read('dist/fixture.umd.js').length);
  });
});

test('packsy build works without any dependencies', (t) => {
  const fixture = createPackage(t, {
    'src/index.js': "export { default } from './value';\n",
    'src/value.js': 'export default 42;\n',
  });
  const { status, output } = fixture.packsy('build');

  assert.equal(status, 0, output);

  for (const file of ['cjs', 'umd', 'umd.min']) {
    const bundle = load(fixture.read(`dist/fixture.${file}.js`), {});

    assert.equal(bundle.exports.default ?? bundle.exports, 42);
  }
});

test('packsy build fails for a syntax error', (t) => {
  const fixture = createPackage(t, { 'src/index.js': 'export const = 1;\n' });

  assert.notEqual(fixture.packsy('build').status, 0);
});
