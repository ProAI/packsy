const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createPackage } = require('./helpers');

const unformatted = 'const a = "a"\n';
const formatted = "const a = 'a';\n";

test('packsy format formats all files', (t) => {
  const fixture = createPackage(t, {
    'src/index.js': unformatted,
    'src/index.ts': unformatted,
    'src/style.css': 'a{color:red}\n',
  });
  const { status, output } = fixture.packsy('format');

  assert.equal(status, 0, output);
  assert.equal(fixture.read('src/index.js'), formatted);
  assert.equal(fixture.read('src/index.ts'), formatted);
  assert.equal(fixture.read('src/style.css'), 'a {\n  color: red;\n}\n');
});

test('packsy format only formats the specified files', (t) => {
  const fixture = createPackage(t, {
    'a.js': unformatted,
    'b.js': unformatted,
  });
  const { status, output } = fixture.packsy('format', 'a.js');

  assert.equal(status, 0, output);
  assert.equal(fixture.read('a.js'), formatted);
  assert.equal(fixture.read('b.js'), unformatted);
});

test('packsy format --no-write --check does not change files', (t) => {
  const fixture = createPackage(t, { 'a.js': unformatted });
  const { status, output } = fixture.packsy('format', '--no-write', '--check');

  assert.equal(status, 1);
  assert.match(output, /a\.js/);
  assert.equal(fixture.read('a.js'), unformatted);
});
