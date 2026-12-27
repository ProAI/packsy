#!/usr/bin/env node
const { spawnSync } = require('cross-spawn');
const path = require('path');
const { pkgDir, resolveBin, validatePkg, hasTypeScript } = require('../utils');

// Validate package.json first.
if (!validatePkg()) {
  process.exit(1);
}

// Lint files second.
const bin = resolveBin('eslint');
const result = spawnSync(bin, ['.'], { stdio: 'inherit' });

if (result.status !== 0) {
  process.exit(result.status);
}

// Check types third.
if (hasTypeScript()) {
  const { status } = spawnSync(
    resolveBin('tsc'),
    ['--project', path.join(pkgDir, 'tsconfig.json'), '--noEmit'],
    { stdio: 'inherit' },
  );

  if (status !== 0) {
    process.exit(status);
  }
}

// TODO: Run tests.
