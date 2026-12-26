const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const packsyDir = path.join(__dirname, '..');
const packsyBin = path.join(packsyDir, 'src/scripts/packsy.js');

// Git sets variables like GIT_DIR while it runs a hook. Remove them, so that the
// tests never touch the packsy repository if they are run by a hook.
const env = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')),
);
env.NO_COLOR = '1';
delete env.FORCE_COLOR;
delete env.BUILD_FORMAT;

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8' });

  if (result.error) {
    throw result.error;
  }

  return { status: result.status, output: result.stdout + result.stderr };
}

// Creates a package in a temporary directory, which is removed after the test.
function createPackage(t, files, pkg = {}) {
  const dir = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), 'packsy-test-')),
  );
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const fixture = {
    dir,
    path: (file) => path.join(dir, file),
    exists: (file) => fs.existsSync(path.join(dir, file)),
    read: (file) => fs.readFileSync(path.join(dir, file), 'utf8'),
    write: (file, content) => {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.writeFileSync(path.join(dir, file), content);
    },
    chmod: (file, mode) => fs.chmodSync(path.join(dir, file), mode),
    packsy: (...args) => run(process.execPath, [packsyBin, ...args], dir),
    git: (...args) => {
      const result = run('git', args, dir);

      if (result.status !== 0) {
        throw new Error(`git ${args.join(' ')} failed: ${result.output}`);
      }

      return result.output;
    },
  };

  const configPath = (name) => JSON.stringify(path.join(packsyDir, name));

  Object.entries({
    'package.json': `${JSON.stringify({ name: 'fixture', version: '1.0.0', ...pkg }, null, 2)}\n`,
    'eslint.config.js': `module.exports = require(${configPath('config-eslint')});\n`,
    '.prettierrc.js': `module.exports = require(${configPath('config-prettier')});\n`,
    ...files,
  }).forEach(([file, content]) => fixture.write(file, content));

  return fixture;
}

module.exports = { createPackage };
