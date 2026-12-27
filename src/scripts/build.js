#!/usr/bin/env node
const path = require('path');
const { spawnSync } = require('cross-spawn');
const {
  resolveBin,
  configDir,
  clearDirectory,
  hasTypeScript,
  getDeclarationArgs,
} = require('../utils');

const customArgs = process.argv.slice(process.argv[2] === 'build' ? 3 : 2);

const formats = ['esm', 'cjs', 'umd', 'umd.min'];

// Clear dist directory.
clearDirectory('dist');

// Setup commands for building bundle concurrently.
const crossEnvBin = resolveBin('cross-env');
const rollupBin = resolveBin('rollup');
const rollupArgs = [
  '--config',
  path.join(configDir, 'rollup.js'),
  '--bundleConfigAsCjs',
  ...customArgs,
];

const toCommand = (commandArgs) => JSON.stringify(commandArgs.join(' '));

const bin = resolveBin('concurrently');
const args = [
  '--raw',
  ...formats.map((format) => {
    const formatArgs = [
      crossEnvBin,
      `BUILD_FORMAT=${format}`,
      rollupBin,
      ...rollupArgs,
    ];

    return toCommand(formatArgs);
  }),
  // Create declarations.
  ...(hasTypeScript()
    ? [toCommand([resolveBin('tsc'), ...getDeclarationArgs()])]
    : []),
];

const result = spawnSync(bin, args, { stdio: 'inherit' });

// Automatically stage .size-snapshot.json
spawnSync('git', ['add', '.size-snapshot.json']);

process.exit(result.status);
