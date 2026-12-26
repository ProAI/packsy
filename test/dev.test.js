const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createPackage } = require('./helpers');

test('packsy dev compiles all files to lib', (t) => {
  const fixture = createPackage(t, {
    'src/index.js': "export { default } from './nested/Hello';\n",
    'src/nested/Hello.js':
      "import React from 'react';\n\nexport default () => <p>Hello</p>;\n",
    'lib/stale.js': 'stale\n',
  });
  const { status, output } = fixture.packsy('dev', '--no-watch');

  assert.equal(status, 0, output);
  assert.equal(fixture.exists('lib/stale.js'), false);
  assert.match(fixture.read('lib/index.js'), /from ['"]\.\/nested\/Hello['"]/);
  assert.match(
    fixture.read('lib/nested/Hello.js'),
    /React\.createElement\("p", null, "Hello"\)/,
  );

  for (const format of ['cjs', 'esm']) {
    assert.equal(
      fixture.read(`dist/fixture.${format}.js`),
      "module.exports = require('../lib/index.js');\n",
    );
  }
});
