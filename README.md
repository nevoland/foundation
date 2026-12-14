# Foundation

🏛️ Base repository for building JavaScript apps or libraries.

<!-- Delete start -->

> To use this template, clone this repository and rename all "Foundation" instances to the name of your library.
> To publish it as a package, follow [Automatic release](#automatic-release).

### Uses

- [Vite](https://vitejs.dev)
- [Vitest](https://vitest.dev)
- [TypeScript](https://www.typescriptlang.org)
- [Oxlint](https://oxc.rs/docs/guide/usage/linter)
- [Oxfmt](https://oxc.rs/docs/guide/usage/formatter)
- [Tailwind](https://tailwindcss.com)
- [Typedoc](https://typedoc.org)
- [NVM](https://github.com/nvm-sh/nvm)

<!-- Delete end -->

## Setup

- `nvm install`
- `cp .env.template .env.local`
- `npm install`
- Install the Oxc extension in your editor to format and fix files on save: the recommended extensions in VS Code, or [Oxc](https://zed.dev/extensions/oxc) in Zed
- Enable GitHub Pages with GitHub Actions as source, once per repository: `gh api --method POST repos/{owner}/{repo}/pages -f build_type=workflow` (or in Settings → Pages → Source → GitHub Actions)

## Demo

The application in `src/client` is published on GitHub Pages at `https://<owner>.github.io/<repo>/` on every push to `main`, or by running the "Publish demo" workflow manually. Each pull request run of the "Preview demo" workflow carries the built application as an artifact: the run summary gives its download link and the command to serve it locally.

The published application is static and calls the server at the first address set among:

- the `SERVER_URL` input of a manual run of "Publish demo"
- the `SERVER_URL` repository variable
- `http://localhost:8080`

To serve it from a local server, allow its origin with `CORS_ORIGINS=https://<owner>.github.io npm start`, and add `http://localhost:3000` (comma-separated) for a preview served locally. Chrome asks for permission before a public page can reach `localhost`, and other browsers may block it.

## Tests

The "Checks" workflow runs `npm test` (lint, format check and unit tests) when a pull request is opened and on every push to it. A new push cancels the run still in progress for the same pull request. It does not run when the pull request only changes Markdown files, `doc/`, `.vscode/`, `.zed/`, workflows other than its own, or `typedoc.config.cjs`. To run it again, use "Re-run all jobs" on its run or in the pull request's Checks tab.

## Library mode

### Features

- List the main features of the library
- Explain how it distinguishes from other libraries

### Usage

Everything is exported from the main entry-point through an ES6 module:

```js
import { add } from "foundation";
```

### Installation

Install with the [Node Package Manager](https://www.npmjs.com/package/foundation):

```bash
npm install foundation
```

### Documentation

Documentation is generated [here](doc/README.md).

### Use the application to test the library

- `npm run dev`
- `npm run dev:test` (or use dedicated Vitest plugin of your IDE)

Import exported library items from the `"#lib"` alias:

```ts
import { add } from "#lib";
```

### Build the library

- `npm run build:lib`

### Automatic release

Each pull request merged into `main`, or into a maintenance branch such as `1.x` or `1.2.x`, publishes a new version of the package with [Release from pull request](https://github.com/nevoland/action-release-from-pull-request):

- The pull request title, such as `feat: Add a feature`, sets the version bump: `feat` releases a minor version, `fix` and `perf` a patch version, and `!` after the type (`feat!:`) a major version. Other types, such as `docs` or `chore`, release nothing.
- The `# Release notes` section of the pull request description becomes the notes of the GitHub release, on the `vX.Y.Z` tag of the version. Writing `BREAKING CHANGE` in it releases a major version.
- The "Check package release" workflow checks the title and release notes of each pull request, and shows in its summary whether merging releases a major, minor or patch version. The "Publish package" workflow releases on each push.

The [package.json](./package.json) stays at version `0.0.0` and flagged `private`. The workflow sets the version and removes the `private` flag at release time only, so the package is never mistakenly published by hand. To enable releases, once per repository:

- Set the `PACKAGE_REGISTRY` repository variable to the registry address: `https://registry.npmjs.org` for npm, or `https://npm.pkg.github.com` for GitHub Packages, which also needs the package name scoped to the repository owner (`@owner/name`).
- For npm, either [add this repository's `package-publish.yml` workflow as a trusted publisher](https://docs.npmjs.com/trusted-publishers) of the package, or set the `NPM_TOKEN` repository secret to an npm automation token. Trusted publishing only works once the package exists on npm, so publish the first version with a token.
- Make the "Title and release notes" check required in the ruleset of `main`.

To fix an older version, create a maintenance branch from its tag (`git switch --create 1.x v1.4.2`), protect it like `main`, and open pull requests against it. Its versions are published with the `release-1.x` dist-tag, so `latest` keeps pointing to the newest version.

## Application mode

### Develop on the application

- `npm run dev`
- `npm run dev:test` (or use dedicated Vitest plugin of your IDE)

### Build and run

- `npm run build:app`
- OPTIONAL: `export ENV_PATH=path/to/extra/dot_env/file`
- `npm start`

### Options

List all environment variables used by the application:

- `CORS_ORIGINS`: Comma-separated origins allowed to call the server from another origin, for example `https://<owner>.github.io`. Unset by default, which allows the same origin only.
- `ENV_PATH`: Path to an optional environment file.
- `LOG_LEVEL`: One of the [supported levels](https://github.com/pinojs/pino/blob/main/docs/api.md#loggerlevels-object) or `"silent"` to disable logging.
- `SERVER_URL`: Address of the server called by the application, without trailing slash, read when building the application or starting the development server. Empty by default, which calls the same origin.
