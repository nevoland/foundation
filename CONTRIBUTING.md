# Contributing

This document describes how to set up, test and release this project, along with the structure and conventions that keep its code simple, readable and scalable.

## Setup

- `nvm install`
- `cp .env.template .env.local`
- `npm install`
- Install the Oxc extension in your editor to format and fix files on save: the recommended extensions in VS Code, or [Oxc](https://zed.dev/extensions/oxc) in Zed

`npm run dev` then serves the application, also meant to try out the library, on `http://localhost:5173`. It updates the page on each change, and restarts the server when a file of `src/server/` changes.

## Project structure

Each kind of export has its own folder, with one export per file, named after it: `lib/tools/add.ts` exports the `add` function. A component file also exports the type of its properties: `src/client/components/Server.tsx` exports `Server` and `ServerProps`.

The `tools/`, `types/` and `components/` folders each have a module with the same name next to them, such as `lib/tools.ts` for `lib/tools/`, which exports everything from their files. Other modules import from it, such as `import { Server } from "./components.js"`. [vite-plugin-module-list](https://github.com/davidbonnet/vite-plugin-module-list) generates these modules, as set up in `vite.config.ts`, each time Vite or Vitest runs, as with `npm run dev` or `npm test`, or with `npx vite-plugin-module-list`: commit them with the files they list, but do not edit them.

- `lib/`: the library, published as the package
  - `main.ts`: the entry point of the package, which exports everything from `types.ts` and `tools.ts`
  - `tools/`: functions, one per file, with their tests next to them
  - `types/`: types, one per file
- `src/client/`: the application, built with Vite and published as the demo
  - `main.tsx`: the entry point, which renders `App.tsx`
  - `components/`: Preact components, one per file
  - `tools/`: functions that only the application uses, one per file
  - `dependencies.ts` and `dependencies/types.ts`: the Preact hooks, functions and types that components use, along with `clsx`, so that components import them from there rather than from `preact` or `clsx`
  - `main.css`: the Tailwind style sheet. In development and tests, `#main.css` loads `main.dev.css` instead, where the `hover`, `focus`, `focus-within` and `active` variants also apply to elements with a `:hover`, `:focus`, `:focus-within` or `:active` class, to show these states without interacting
- `src/server/`: the Express server, which Node runs without a build step
  - `main.ts`: the entry point, which serves the application through the Vite development server, or the built application of `public/` in production
  - `middlewares/`: Express middlewares, one per file
  - `logger.ts`: the Pino logger, with its production transport in `logger-transports/`
  - `watch.js`: starts the server for `npm run dev`, and restarts it on each change
- `src/public/`: files copied as they are into the built application
- `doc/`: the API documentation, generated from the TSDoc comments of `lib/` by `npm run build:doc`

`npm run build:lib` builds the library into `dist/`, as `npm install` does, without checking its types: `npm run lint` checks them, with `tsconfig.json` and with the `tsconfig.package.json` of the build, which keeps Node's types and `.ts` import extensions out of `lib/`. `npm run build:app` builds the application into `public/`. Neither folder is committed.

To add another kind of export, such as constants or hooks, create its folder and add a `moduleList` entry for it in `vite.config.ts`, with `type: true` in its `mode` for types. Export it from `lib/main.ts` if it belongs to the package.

The application and its tests import the library from the `#lib` alias, set in the `imports` of `package.json`:

```ts
import { add } from "#lib";
```

Relative imports keep their extension, as Oxlint requires: `.js` in `lib/`, since TypeScript leaves import paths as they are when it builds `dist/`, and `.ts` in `src/server/`, which Node runs directly.

## Naming conventions

Variables, functions, components and types are named with whole words, such as `request` and `response` rather than `req` and `res`, apart from `props` and `id`. Oxlint also rejects names shorter than three characters, except a few such as `i` and `x`.

The parts of a name come in this order:

1. Action, for functions
2. Entity
3. Property of the entity (optional)
4. Collection suffix: none for a single value, `List` for an array, `Map` for a record

Examples:

- `formatUserName`: `format` (action) + `User` (entity) + `Name` (property)
- `USER_ROLE_LIST`: `USER` (entity) + `ROLE` (property) + `LIST` (suffix)

The entity is always in singular, so that searching for it finds every related name, even for collections: `userList`, not `users`. The collection suffix applies to everything that holds or returns an array or a record (`Record<string, …>`): variables, constants, functions and types.

### Files

- A module is named exactly like what it exports, case included: `add.ts`, `Server.tsx`, `USER_ROLE_LIST.ts`.
- A test file adds `.test` before the extension of the module it tests: `add.test.ts`.
- Other files and folders, such as entry points and scripts, are in lowercase, with words separated by dashes: `main.ts`, `src/server/watch.js`, `src/server/logger-transports/`.

### Components

Component names are in PascalCase. They start with the entity they relate to, followed by parts from the most general to the most specific: `User`, `UserSelector`, `UserList`, `UserListCellName`.

- A component that makes up another one starts with its name: `Table`, `TableRow`, `TableCell`.
- The type of its properties is its name followed by `Props`: `ServerProps`.
- Common parts:
  - `List`: lists items, in a list or a table
  - `Selector`: selects one or several items
  - `Editor`: edits an entity
  - `Card`: summarizes an entity
  - `Name`: shows the name of an entity
  - `Action`: triggers an action on an entity, such as deleting it
  - `Dialog`: shows a component in a dialog, often an editor or an action

### Component properties

1. `value` holds the data that the component renders.
2. Boolean properties have a plain name, such as `open` or `disabled`, without `is`, and default to `false`, so that `<Dialog open />` turns them on.
3. Callbacks start with `on`, such as `onChange` or `onClose`: like events, they tell the parent component what happened.
4. Properties that take a component start with an uppercase letter, such as `Icon`.

### Functions

Function names are in camelCase, and usually start with a verb followed by what they act on: `formatJson`, `observeDarkMode`. A function that converts a value into another is named after the value it returns, followed by `From` and the value it takes: `dateFromTimestamp`. Hooks start with `use`: `useDarkMode`.

### Constants

Constant names are in uppercase snake case: `USER_ROLE_LIST`, `USER_ROLE_LABEL_MAP`.

### Types

Type names follow the rules of component names: `User`, `UserList`, `UserRole`.

### NPM scripts

NPM scripts are named after what they do, followed by their target and variant when they have one, separated by colons: `build:lib`, `build:doc:save`, `lint:fix`. Those that run one kind of tests are named `test:<kind>`, such as `test:unit` and its `test:unit:coverage` variant. `npm test` runs them with `npm run`, along with `lint` and `format`, rather than repeating their commands.

## Tests

The "Checks" workflow runs `npm test` (lint, format check and unit tests with coverage) when a pull request is opened, on every push to it, and in the merge queue of `main`, on the pull request combined with `main` and the pull requests queued before it (see [Repository setup](#repository-setup)). A new push cancels the run still in progress for the same pull request. When the pull request only changes Markdown files, `doc/`, `.vscode/`, `.zed/`, workflows other than its own, or `typedoc.config.cjs` (listed in `.github/actions/changes/action.yml`), it passes at once without testing. To run it again, use "Re-run all jobs" on its run or in the pull request's Checks tab.

### Unit tests

Unit tests run with [Vitest](https://vitest.dev), set up in the `test` section of `vite.config.ts`. They share the plugins and the module resolution of the application, including the `#lib` alias, but run from the root of the repository (`--root=./`) instead of `src/client/`:

- `npm run test:unit` runs them once.
- `npm run dev:test` runs them on each change. It updates their snapshots, as the Vitest extension recommended for VS Code also does: review snapshot changes before committing them.

A test file sits next to the module it tests, such as `lib/tools/add.test.ts`. Tests are declared with `test` at the root of the file: `describe` and `it` are not used, since the file already groups its tests, and each test name reads as a statement on its own, such as `test("adds two numbers", …)`.

> [!IMPORTANT]
> Unit tests run in Node and never simulate a browser: no `jsdom` or `happy-dom` environment, neither in the configuration nor through a `// @vitest-environment` comment. In test files, Oxlint rejects any environment comment, along with imports of `jsdom`, `happy-dom` and similar packages. A simulated DOM is incomplete and differs from real browsers. Keep the logic that does not need a browser in tools, where unit tests can cover it.

### Coverage

`npm run test:unit:coverage` measures the line, function, branch and statement coverage of `lib/` and `src/`, and fails when one falls below its threshold in `vite.config.ts`. When coverage improves, it raises those thresholds: commit them with your change. The goal is 80%. When a change has to lower coverage, such as user interface code that only browser tests can check, lower the thresholds in the same pull request.

## Demo

The application in `src/client` is published on GitHub Pages at `https://<owner>.github.io/<repo>/` on every push to `main`, or by running the "Publish demo" workflow manually. Each pull request run of the "Preview demo" workflow carries the built application as an artifact: the run summary gives its download link and the command to serve it locally. In the merge queue, it only checks that the application builds. It builds nothing for the pull requests that "Checks" does not test (see [Tests](#tests)).

The published application is static and calls the server at the first address set among:

- the `SERVER_URL` input of a manual run of "Publish demo"
- the `SERVER_URL` [repository variable](README.md#repository-variables)
- `http://localhost:8080`

To serve it from a local server, allow its origin with `CORS_ORIGINS=https://<owner>.github.io npm start`, and add `http://localhost:3000` (comma-separated) for a preview served locally. Chrome asks for permission before a public page can reach `localhost`, and other browsers may block it.

## Automatic release

Each pull request merged into `main`, into a maintenance branch such as `1.x` or `1.2.x`, or into a prerelease branch such as `2.0.0-beta`, publishes a new version of the package with [Release from pull request](https://github.com/nevoland/action-release-from-pull-request):

- The pull request title, such as `feat: Add a feature`, sets the version bump: `feat` releases a minor version, `fix` and `perf` a patch version, and `!` after the type (`feat!:`) a major version. Other types, such as `docs` or `chore`, release nothing.
- The `# Release notes` section of the pull request description becomes the notes of the GitHub release, on the `vX.Y.Z` tag of the version. Writing `BREAKING CHANGE` in it releases a major version.
- The "Check release" workflow checks the title and release notes of each pull request, and shows in its summary whether merging releases a major, minor or patch version. In the merge queue, it passes without checking them again. The "Publish release" workflow releases on each push: it builds and publishes the package, and runs no tests, since the merge queue of `main`, or the up-to-date requirement of maintenance and prerelease branches, tested each commit as it lands (see [Repository setup](#repository-setup)).
- Each release bumps the highest `vX.Y.Z` tag reachable from its commit. Once `npm run setup:github` has run, only admins and the `<owner>` app can create, move or delete `v*` tags, so "Publish release" creates them with the app's token.

The [package.json](./package.json) stays at version `0.0.0` and flagged `private`. The workflow sets the version and removes the `private` flag at release time only, so the package is never mistakenly published by hand. Releases need a one-time setup: see [Repository setup](#repository-setup).

To fix an older version, have an admin create a maintenance branch from its tag (`git switch --create 1.x v1.4.2`, then push it), and open pull requests against it: the `maintenance` and `reviews` rulesets cover `X.x` and `X.Y.x` branches, which only admins can create or delete. A pull request into such a branch merges only when it is up to date with it: use "Update branch" when it falls behind. Its versions are published with the `release-1.x` dist-tag, so `latest` keeps pointing to the newest version.

To prepare a new version, have an admin create a prerelease branch from `main`, named after that version and a channel, `alpha`, `beta` or `rc`, such as `2.0.0-beta`, and open pull requests against it: the same rulesets cover it, and it has the same up-to-date requirement. Each merge that releases publishes the next prerelease of that version, such as `2.0.0-beta.3`, with the dist-tag of its channel, such as `beta`. To move to another channel, an admin renames the branch on GitHub, such as to `2.0.0-rc`. To ship, merge a pull request from the branch into `main`, titled for example `chore: release 2.0.0`: it releases `2.0.0` with the `latest` dist-tag. [Preparing a new version](https://github.com/nevoland/action-release-from-pull-request#preparing-a-new-version) describes the rules that the checks enforce, such as one version per channel at a time.

## Dependencies

Dependabot looks every week for versions released at least 3 days earlier (its default), and opens pull requests: for npm, one with every minor and patch update and one per major update; for GitHub Actions, one with every update. Security updates skip the wait. The "Update Node" workflow checks every day for a newer Node long-term support release, and opens a pull request that moves `.nvmrc` to it, along with `@types/node` when the major changes. Their titles release nothing, and they join the merge queue on their own once the required checks pass, without the approval that other pull requests need.

- To skip an update, close its pull request: Dependabot skips that version, and "Update Node" waits for the next release. Closing a grouped pull request skips nothing: comment `@dependabot ignore <dependency>` on it instead, optionally followed by `major version`, `minor version` or `patch version`.
- To take an update over, push to its pull request: it still merges on its own once the checks pass, without approval.
- To retry an update, use "Re-run failed jobs" on its failed run, or comment `@dependabot recreate` on a Dependabot pull request.

Nobody gets notified when the checks of an automated pull request fail, since a bot started them: look at the open pull requests now and then, as Dependabot also pauses itself when its pull requests stay untouched for 90 days. The actions that only "Publish demo" uses are not tried before their update merges: if one breaks, "Publish demo" fails on `main` and the previous demo stays online.

Nothing merges on its own until the `<owner>` GitHub App exists (see [Repository setup](#repository-setup)) and `npm run setup:github` has run. The `<owner>` app can write code and workflow files in every repository it is installed on, and, in those whose rulesets let it bypass them, merge without approval and create, move or delete `v*` tags. In an organization, every repository's workflows can read the app's private key, so anyone who can push a workflow to one of them can do the same.

## Repository setup

Run `npm run setup:github`, as a repository admin, once per repository and after each change to the JSON files of `.github`. It runs [setup-github](https://github.com/nevoland/setup-github), which makes the repository match them: it prints each change, skips what already matches, and deletes the rulesets that have no file in `.github/rulesets`, including those added on github.com. It uses the token of the [GitHub CLI](https://cli.github.com), unless `GH_TOKEN` or `GITHUB_TOKEN` is set (see [Access](https://github.com/nevoland/setup-github#access)).

`.github/rulesets` holds four rulesets, which admins can bypass. The `main` ruleset covers the default branch, the `maintenance` ruleset the maintenance and prerelease branches, and the `reviews` ruleset all of them. `main` and `maintenance` require the "Lint and unit tests", "Artifact" and "Title and release notes" checks from GitHub Actions only: their `integration_id`, 15368, is the identifier of the GitHub Actions app, so change it if a check moves to another service. They also block force pushes, and let only admins create or delete these branches. Since "Publish release" runs no tests, they make sure that each commit was tested as it lands (see [Automatic release](#automatic-release)):

- `main` requires a merge queue. "Merge when ready" adds an approved pull request to it, and the queue squash merges it once the required checks pass on the pull request combined with `main` and the pull requests queued before it, up to five at a time. The workflows behind these checks also run on `merge_group` events for this, and a check that reports nothing within 60 minutes counts as failed. GitHub offers merge queues to public repositories owned by an organization, and to private ones on GitHub Enterprise Cloud: elsewhere, `npm run setup:github` fails on this rule.
- `maintenance` requires pull requests to be up to date with their branch instead, since GitHub refuses a merge queue in a ruleset whose branch names have wildcards.

The `reviews` ruleset requires a pull request, squash merged once one reviewer approves it and its conversations are resolved. It exempts the `<owner>` GitHub App so that the updates the app merges skip the approval (see [Dependencies](#dependencies)): with an `always` bypass, auto-merge would still wait for the approval, and the checks stay in `main` and `maintenance` since an exemption covers a whole ruleset. The `tags` ruleset lets only admins and the app create, move or delete `v*` tags, which "Publish release" creates with the app's token (see [Automatic release](#automatic-release)): the app bypasses it with `always` rather than `exempt`, so that each bypass leaves an audit entry. The `reviews` and `tags` rulesets name the app by its slug (`"actor_slug": "{owner}"`) rather than by its identifier, which differs per owner.

`.github/repository-settings.json` sets squash merges only, merged branches deleted, auto-merge, GitHub Pages, Dependabot security updates and a read-only default workflow token (declare `permissions:` in new workflows). The `<owner>` GitHub App comes from `setup-github --bots`, run where the bot files of the owner are kept, such as `<owner>/<owner>` (see [Bots](https://github.com/nevoland/setup-github#bots)): until it exists, `npm run setup:github` stops, since the `reviews` and `tags` rulesets name it.

To enable [releases](#automatic-release), once per repository:

- Add the `PACKAGE_REGISTRY` [repository variable](README.md#repository-variables) to `.github/repository-settings.json`, then run `npm run setup:github`.
- For npm, either [add this repository's `release-publish.yml` workflow as a trusted publisher](https://docs.npmjs.com/trusted-publishers) of the package, or set the `NPM_TOKEN` repository secret to an npm automation token. Trusted publishing only works once the package exists on npm, so publish the first version with a token.
