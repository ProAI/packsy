const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const { createPackage } = require('./helpers');

const packsyScript = path.join(__dirname, '../src/scripts/packsy.js');

// Creates a git repository with an initial commit. lint-staged runs the packsy
// binary of the package, so install one that points to this working copy.
function createRepository(t, files = {}) {
  const fixture = createPackage(t, {
    '.gitignore': 'node_modules\n',
    'node_modules/.bin/packsy': `#!/bin/sh\nexec node "${packsyScript.replaceAll('\\', '/')}" "$@"\n`,
    'node_modules/.bin/packsy.cmd': `@node "${packsyScript}" %*\r\n`,
    ...files,
  });
  fixture.chmod('node_modules/.bin/packsy', 0o755);

  fixture.git('init');
  fixture.git('config', 'user.name', 'Test');
  fixture.git('config', 'user.email', 'test@example.com');
  fixture.git('config', 'core.autocrlf', 'false');
  fixture.git('config', 'commit.gpgsign', 'false');
  fixture.git('add', '.');
  fixture.git('commit', '--no-verify', '-m', 'Initial commit');

  return fixture;
}

test('packsy pre-commit formats staged files', (t) => {
  const fixture = createRepository(t);
  fixture.write('a.js', 'export default "a"\n');
  fixture.write('b.md', '*  b\n');
  fixture.write('unstaged.js', 'export default "a"\n');
  fixture.git('add', 'a.js', 'b.md');

  const { status, output } = fixture.packsy('pre-commit');

  assert.equal(status, 0, output);
  assert.equal(fixture.git('show', ':a.js'), "export default 'a';\n");
  assert.equal(fixture.git('show', ':b.md'), '- b\n');
  assert.equal(fixture.read('unstaged.js'), 'export default "a"\n');
});

test('packsy pre-commit rejects lint errors in staged files', (t) => {
  const fixture = createRepository(t);
  fixture.write('a.js', 'var a = 1;\n');
  fixture.git('add', 'a.js');

  const { status, output } = fixture.packsy('pre-commit');

  assert.equal(status, 1);
  assert.match(output, /no-var/);
});

test('packsy pre-commit validates a staged package.json', (t) => {
  const fixture = createRepository(t);
  fixture.write(
    'package.json',
    '{ "name": "fixture", "dependencies": { "a": "file:../a" } }\n',
  );

  // not staged yet
  assert.equal(fixture.packsy('pre-commit').status, 0);

  fixture.git('add', 'package.json');
  const { status, output } = fixture.packsy('pre-commit');

  assert.equal(status, 1);
  assert.match(output, /Dependency "a" must be mapped/);
});
