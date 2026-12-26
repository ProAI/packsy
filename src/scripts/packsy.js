#!/usr/bin/env node

const command = process.argv[2];

if (command === 'build') {
  require('./build');
} else if (command === 'dev') {
  require('./dev');
} else if (command === 'format') {
  require('./format');
} else if (command === 'lint') {
  require('./lint');
} else if (command === 'pre-commit') {
  require('./pre-commit');
} else if (command === 'validate') {
  require('./validate');
} else {
  console.error(`Unknown command "${command}"`);
  process.exit(1);
}
