# 📦 Packsy

This package helps you to set up a new npm package blazing fast. Use eslint, prettier, babel and rollup with zero configuration.

🛠 See [packsy-starter](https://github.com/ProAI/packsy-starter) for usage example and starter kit.

## Installation

```shell
npm install --save-dev packsy eslint
# or
yarn add --dev packsy eslint
```

Packsy requires ESLint 10 and Node.js 22.22.1 or 24 or newer.

## Commands

| Name                | Description                                                              |
| ------------------- | ------------------------------------------------------------------------ |
| `packsy build`      | Builds production ready bundles with Rollup. Output directory is `dist`. |
| `packsy dev`        | Compiles files for development with Babel. Output directory is `lib`.    |
| `packsy format`     | Formats all files. All Prettier cli options can be used.                 |
| `packsy lint`       | Lints all files. All ESLint cli options can be used.                     |
| `packsy pre-commit` | Formats and lints all staged files, validates `package.json`.            |
| `packsy validate`   | Lints and type checks all files, validates `package.json`.               |

## Prettier and ESLint configs

The package provides a default Prettier and ESLint configuration:

```js
// .prettierrc.js
module.exports = require('packsy/config-prettier');
```

```js
// eslint.config.js
module.exports = require('packsy/config-eslint');
```

The ESLint config is a flat config, so it can be extended:

```js
// eslint.config.js
const packsy = require('packsy/config-eslint');

module.exports = [
  ...packsy,
  {
    rules: {
      // your overrides
    },
  },
];
```

The output directories `dist` and `lib` are ignored, and Jest globals are defined for test files (`*.test.js`, `*.spec.js` and files in `__tests__`).

## TypeScript

The entry file can be `src/index.js`, `.jsx`, `.ts` or `.tsx`, and JavaScript and TypeScript files can be mixed. If the package has a `tsconfig.json`, `packsy validate` also checks the types, and `packsy build` and `packsy dev` create declarations in `dist/types`:

```json
{
  "types": "dist/types/index.d.ts"
}
```

Declarations are created for all files that `tsconfig.json` includes, and these must be in `src`. If it includes other files, e.g. the tests, add a `tsconfig.build.json` that only includes `src`.

## Pre-commit hook

Packsy uses [husky](https://typicode.github.io/husky/) 9 for git hooks. Add a `prepare` script to your `package.json` and run `npm install` to set up husky:

```json
{
  "scripts": {
    "prepare": "husky"
  }
}
```

Then create the file `.husky/pre-commit` with the following content:

```shell
packsy pre-commit
```

## Migrating from 0.2

- Node.js 20 is no longer supported.
- husky is updated from version 4 to 9, which ignores the `husky` entry in `package.json`, so **your pre-commit hook no longer runs until you migrate it**. Remove the entry and set up the hook as shown above.
- `.eslintrc.js` is no longer supported. Replace it with an `eslint.config.js` as shown above, and move the entries of `.eslintignore` to `ignores`.
- Install `eslint` as a dev dependency of your package.
- `eslint-config-airbnb` is replaced by the recommended rules of ESLint, typescript-eslint and the React, JSX accessibility and import plugins, so far fewer rules are enabled. Disable comments for rules that are no longer enabled are reported as warnings; `eslint --fix` removes them.
- `eslint-plugin-import` is replaced by [`eslint-plugin-import-x`](https://github.com/un-ts/eslint-plugin-import-x). Rename the `import/` prefix of rules in your overrides and disable comments to `import-x/`.
- `/* eslint-env */` comments are reported as errors by ESLint 10. Remove them.
- `react-hooks/rules-of-hooks` and `react-hooks/exhaustive-deps` are now enabled.

## Development workflow (linked package)

Link the package as usual using yarn's or npm's `link`/`unlink` commands first. Then execute `packsy dev`.

`packsy dev` compiles all files with babel in watch mode, so that a file will be compiled every time that you change it.

## Projects that use Packsy

- 🚚 [react-transporter](https://github.com/ProAI/react-transporter)
- 🎨 [react-essentials](https://github.com/ProAI/react-essentials)
- 📥 [react-stacks](https://github.com/ProAI/react-stacks)
- 🏷️ [react-metadata](https://github.com/ProAI/react-metadata)
- 🌍 [intlized-components](https://github.com/ProAI/intlized-components)
- 🌟 [extended-components](https://github.com/ProAI/extended-components)

## FAQ

**What is the difference between `packsy build` and `packsy dev`?**

First the output folders are different (`dist` for build and `lib` for dev command). Second the build command uses Rollup (with Babel) while dev uses only Babel. Using only Babel leads to faster compile times, which is useful for development. Also the dev command uses the watch mode of Babel.

## Inspiration

This package is inspired by Kent C. Dodds's awesome package [kcd-scripts](https://github.com/kentcdodds/kcd-scripts).

## License

This package is released under the [MIT License](LICENSE).
