const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createPackage } = require('./helpers');

test('packsy validate accepts a valid package', (t) => {
  const { status, output } = createPackage(
    t,
    { 'src/index.js': 'export default 1;\n' },
    { dependencies: { a: '^1.0.0' }, devDependencies: { b: '2.0.0' } },
  ).packsy('validate');

  assert.equal(status, 0, output);
});

test('packsy validate rejects dependencies without a version', (t) => {
  const { status, output } = createPackage(
    t,
    {},
    {
      dependencies: { a: 'file:../a', b: '^1.0.0' },
      devDependencies: { c: 'github:user/c', d: 'git+ssh://git@host/d.git' },
    },
  ).packsy('validate');

  assert.equal(status, 1);
  assert.deepEqual(output.match(/Dependency "\w" must be mapped/g), [
    'Dependency "a" must be mapped',
    'Dependency "c" must be mapped',
    'Dependency "d" must be mapped',
  ]);
});

test('packsy validate rejects lint errors', (t) => {
  const { status, output } = createPackage(t, {
    'src/index.js': 'var a = 1;\n',
  }).packsy('validate');

  assert.equal(status, 1);
  assert.match(output, /no-var/);
});
