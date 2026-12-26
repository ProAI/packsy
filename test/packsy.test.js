const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createPackage } = require('./helpers');

test('packsy fails for an unknown command', (t) => {
  const { status, output } = createPackage(t, {}).packsy('unknown');

  assert.equal(status, 1);
  assert.match(output, /Unknown command "unknown"/);
});
