#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { spawn } = require('cross-spawn');
const {
  pkg,
  pkgDir,
  resolveBin,
  configDir,
  clearDirectory,
  sourceExtensions,
  hasTypeScript,
  getDeclarationArgs,
} = require('../utils');

const customArgs = process.argv.slice(process.argv[2] === 'dev' ? 3 : 2);
const relativePkgDir = path.relative(process.cwd(), pkgDir);

// Clear dist and lib directory.
clearDirectory('dist');
clearDirectory('lib');

// Create entry files.
fs.writeFileSync(
  path.join(pkgDir, 'dist', `${pkg.name}.cjs.js`),
  "module.exports = require('../lib/index.js');\n",
  'utf8',
);
fs.writeFileSync(
  path.join(pkgDir, 'dist', `${pkg.name}.esm.js`),
  "module.exports = require('../lib/index.js');\n",
  'utf8',
);

const bin = resolveBin('babel');
const args = [
  '--config-file',
  path.join(configDir, 'babel.js'),
  '--out-dir',
  path.join(relativePkgDir, 'lib'),
  path.join(relativePkgDir, 'src'),
  '--extensions',
  sourceExtensions.join(','),
  '--ignore',
  '**/*.d.ts',
  // --no-watch is an option of packsy, Babel does not know it.
  ...customArgs.filter((arg) => arg !== '--no-watch'),
];

const watch = !customArgs.includes('--no-watch');

if (watch) {
  args.push('--watch');
}

const commands = [[bin, args]];

// Create declarations.
if (hasTypeScript()) {
  commands.push([
    resolveBin('tsc'),
    [
      ...getDeclarationArgs(),
      ...(watch ? ['--watch', '--preserveWatchOutput'] : []),
    ],
  ]);
}

// Run all commands at the same time, because they do not end in watch mode.
commands.forEach(([command, commandArgs]) => {
  const child = spawn(command, commandArgs, { stdio: 'inherit' });

  child.on('error', (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
  child.on('exit', (status) => {
    if (status !== 0) {
      process.exitCode = 1;
    }
  });
});
