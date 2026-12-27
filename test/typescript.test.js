const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createPackage } = require('./helpers');

const files = {
  'tsconfig.json': JSON.stringify({
    compilerOptions: {
      target: 'esnext',
      module: 'esnext',
      moduleResolution: 'bundler',
      strict: true,
      allowJs: true,
      noEmit: true,
    },
    include: ['src'],
  }),
  'src/index.ts': `import type { Name } from './types';
import Greeting from './Greeting';
import legacy from './legacy';

export type { Name };
export { Greeting, legacy };
`,
  'src/Greeting.ts': `import type { Name } from './types';

export default class Greeting {
  name: Name;

  language?: string;

  constructor(name: Name) {
    this.name = name;
  }
}
`,
  'src/legacy.js': 'export default 42;\n',
  'src/types.d.ts': 'export type Name = string;\n',
};

test('packsy build compiles TypeScript and creates declarations', (t) => {
  const fixture = createPackage(t, files);
  const { status, output } = fixture.packsy('build');

  assert.equal(status, 0, output);

  for (const file of ['cjs', 'umd', 'umd.min']) {
    const { Greeting, legacy } = require(
      fixture.path(`dist/fixture.${file}.js`),
    );
    const greeting = new Greeting('you');

    assert.equal(legacy, 42);
    assert.equal(greeting.name, 'you');
    assert.ok('language' in greeting, 'keeps fields without a value');
  }

  assert.match(fixture.read('dist/types/index.d.ts'), /Greeting, legacy/);
  assert.match(fixture.read('dist/types/Greeting.d.ts'), /name: Name;/);
  assert.ok(fixture.exists('dist/types/legacy.d.ts'));
});

test('packsy build prefers tsconfig.build.json for declarations', (t) => {
  const fixture = createPackage(t, {
    ...files,
    'tsconfig.json': files['tsconfig.json'].replace(
      '"src"',
      '"src","example.ts"',
    ),
    'tsconfig.build.json': '{ "extends": "./tsconfig", "include": ["src"] }',
    'example.ts': 'export const example = 1;\n',
  });
  const { status, output } = fixture.packsy('build');

  assert.equal(status, 0, output);
  assert.ok(fixture.exists('dist/types/index.d.ts'));
});

test('packsy build fails for a type error', (t) => {
  const fixture = createPackage(t, {
    ...files,
    'src/legacy.js': 'export default 42;\n',
    'src/index.ts': "export const value: number = 'text';\n",
  });
  const { status, output } = fixture.packsy('build');

  assert.notEqual(status, 0);
  assert.match(output, /TS2322/);
});

test('packsy dev compiles TypeScript and creates declarations', (t) => {
  const fixture = createPackage(t, files);
  const { status, output } = fixture.packsy('dev', '--no-watch');

  assert.equal(status, 0, output);
  assert.ok(fixture.exists('lib/index.js'));
  assert.ok(fixture.exists('lib/legacy.js'));
  assert.equal(fixture.exists('lib/types.d.js'), false);
  assert.doesNotMatch(fixture.read('lib/Greeting.js'), /: Name/);
  assert.ok(fixture.exists('dist/types/index.d.ts'));
});

test('packsy validate checks types', (t) => {
  const fixture = createPackage(t, files);
  const valid = fixture.packsy('validate');

  assert.equal(valid.status, 0, valid.output);

  fixture.write('src/index.ts', "export const value: number = 'text';\n");
  const invalid = fixture.packsy('validate');

  assert.notEqual(invalid.status, 0);
  assert.match(invalid.output, /TS2322/);
});
