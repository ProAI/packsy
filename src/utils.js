const fs = require('fs');
const path = require('path');
const rawWhich = require('npm-which');
const { readPackageUpSync } = require('read-package-up');
const rimraf = require('rimraf');
const mkdirp = require('mkdirp');

// all prettier supported file types
const fileExtensions = {
  style: 'css|less|scss',
  graphql: 'graphql|gql',
  html: 'html',
  js: 'js|jsx',
  json: 'json',
  markdown: 'md|markdown|mdown|mkdn',
  mdx: 'mdx',
  ts: 'ts|tsx',
  vue: 'vue',
  yaml: 'yaml|yml',
};

// copied from https://github.com/kentcdodds/kcd-scripts/blob/master/src/utils.js
const { packageJson: pkg, path: pkgPath } = readPackageUpSync({
  cwd: fs.realpathSync(process.cwd()),
});

const pkgDir = path.dirname(pkgPath);
const packsyDir = path.join(__dirname, '..');
const configDir = path.join(__dirname, 'config');

// file extensions of the source files that are compiled
const sourceExtensions = ['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx'];

const which = rawWhich(packsyDir);

function resolveBin(modName) {
  return which.sync(modName);
}

// Returns the path of the entry file relative to the package directory.
function getEntry() {
  const entry = ['index.js', 'index.jsx', 'index.ts', 'index.tsx']
    .map((file) => path.join('src', file))
    .find((file) => fs.existsSync(path.join(pkgDir, file)));

  return entry || path.join('src', 'index.js');
}

// A package with a tsconfig.json is type checked, and its declarations are
// part of the build.
function hasTypeScript() {
  return fs.existsSync(path.join(pkgDir, 'tsconfig.json'));
}

// Arguments of tsc to create the declarations. The package can use a
// tsconfig.build.json, e.g. if tsconfig.json also includes the tests.
function getDeclarationArgs() {
  const buildConfig = path.join(pkgDir, 'tsconfig.build.json');

  return [
    '--project',
    fs.existsSync(buildConfig)
      ? buildConfig
      : path.join(pkgDir, 'tsconfig.json'),
    '--noEmit',
    'false',
    '--declaration',
    '--emitDeclarationOnly',
    '--rootDir',
    path.join(pkgDir, 'src'),
    '--outDir',
    path.join(pkgDir, 'dist', 'types'),
  ];
}

function clearDirectory(dir) {
  const dirPath = path.join(pkgDir, dir);

  rimraf.sync(dirPath);
  mkdirp.sync(dirPath);
}

function validatePkg() {
  const errors = [];

  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  Object.entries(deps).forEach(([name, version]) => {
    if (
      version.startsWith('file:') ||
      version.startsWith('link:') ||
      version.startsWith('github:') ||
      version.startsWith('git+ssh:') ||
      version.startsWith('git+https:') ||
      version.startsWith('git:')
    ) {
      errors.push(`Dependency "${name}" must be mapped to a version.`);
    }
  });

  if (errors.length > 0) {
    errors.forEach((error) => {
      console.error(`Error in package.json: ${error}`);
    });

    return false;
  }

  return true;
}

module.exports = {
  pkgDir,
  packsyDir,
  configDir,
  resolveBin,
  pkg,
  fileExtensions,
  sourceExtensions,
  getEntry,
  hasTypeScript,
  getDeclarationArgs,
  clearDirectory,
  validatePkg,
};
