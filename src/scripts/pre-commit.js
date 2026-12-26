#!/usr/bin/env node
const path = require('path');
const { spawnSync } = require('cross-spawn');
const { resolveBin, validatePkg, configDir } = require('../utils');

const customArgs = process.argv.slice(process.argv[2] === 'pre-commit' ? 3 : 2);

const isPackageJsonStaged = Boolean(
  spawnSync('git', [
    'diff',
    '--cached',
    '--name-only',
    'package.json',
  ]).stdout.toString(),
);

// Validate package.json if file is staged.
if (isPackageJsonStaged) {
  // Prevent that staged version differs from local version.
  spawnSync('git', ['add', 'package.json']);

  if (!validatePkg()) {
    process.exit(1);
  }
}

const bin = resolveBin('lint-staged');
const args = [
  '--config',
  path.join(configDir, 'lint-staged.js'),
  ...customArgs,
];

const result = spawnSync(bin, args, { stdio: 'inherit' });

process.exit(result.status);
