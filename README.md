# {{title}}

{{description}}

<!-- part:template -->

> [!NOTE]
> This repository is a template. Create a project from it with `npm init @nevoland my-project`: [`@nevoland/create`](https://github.com/nevoland/create) asks what the project needs, such as a package to publish, an application or a server, then removes the parts it doesn't need and replaces the placeholders with the answers. In a clone of a repository made from this one on GitHub, with "Use this template" or a fork, run `npm init @nevoland` instead. [Template](CONTRIBUTING.md#template) describes how the template works.

Built with [Vite](https://vitejs.dev), [Vitest](https://vitest.dev), [TypeScript](https://www.typescriptlang.org), [Oxlint](https://oxc.rs/docs/guide/usage/linter), [Oxfmt](https://oxc.rs/docs/guide/usage/formatter), [Tailwind](https://tailwindcss.com), [Typedoc](https://typedoc.org), [NVM](https://github.com/nvm-sh/nvm), and [Setup GitHub](https://github.com/nevoland/setup-github).

<!-- /part:template -->
<!-- part:client -->

The demo is published on GitHub Pages at `https://{{owner}}.github.io/{{name}}/`.

<!-- /part:client -->
<!-- part:publish -->

## Library

- List the main features of the library
- Explain how it distinguishes from other libraries

<!-- part:client -->

Install [the package](https://www.npmjs.com/package/{{package}}) with `npm install {{package}}`, and import everything from its main entry point, an ES module, as described in its [documentation](https://{{owner}}.github.io/{{name}}/doc/):

<!-- /part:client -->
<!-- part:!client -->

Install [the package](https://www.npmjs.com/package/{{package}}) with `npm install {{package}}`, and import everything from its main entry point, an ES module:

<!-- /part:!client -->

```js
import { add } from "{{package}}";
```

<!-- /part:publish -->
<!-- part:server -->

## Server

After the [setup](CONTRIBUTING.md#setup), start the server with `npm start`, which reads each of these environment variables from the environment, else from the file at `ENV_PATH`, else from `.env`:

- `CORS_ORIGINS`: Comma-separated origins allowed to call the server from another origin, for example `https://{{owner}}.github.io`. Unset by default, which allows the same origin only.
- `ENV_PATH`: Path to an optional environment file.
- `HOSTNAME`: Address that the server listens on. Empty by default, which listens on every address.
- `LOG_LEVEL`: One of the [supported levels](https://github.com/pinojs/pino/blob/main/docs/api.md#loggerlevels-object), or `silent` to disable logging. `info` by default.
- `NODE_ENV`: `production` in `.env`, which writes each log on one line, with its time, level and JSON content. Any other value pretty-prints the logs, as `npm run dev` does.
  <!-- part:client -->
  In production, the server serves the application that `npm run build:app` builds into `public/`, and otherwise serves it from its sources through Vite, with hot module reload.
  <!-- /part:client -->
- `PORT`: Port that the server listens on, `8080` in `.env`.
  <!-- part:client -->
- `SERVER_URL`: Address of the server called by the application, without trailing slash, read when building the application or starting the development server. Empty by default, which calls the same origin.
  <!-- /part:client -->

<!-- /part:server -->

## Repository variables

The workflows read these variables:

- `BOT_CLIENT_ID`: Client identifier of the `{{owner}}` GitHub App, stored with its `BOT_PRIVATE_KEY` secret by `setup-github --bots` (see [Bots](https://github.com/nevoland/setup-github#bots)). Without it, Dependabot updates don't merge on their own, and "Update Node" doesn't run.
  <!-- part:publish -->
  Releases then use the workflow's token.
- `PACKAGE_REGISTRY`: Address of the registry that releases publish the package to: `https://registry.npmjs.org` for npm, or `https://npm.pkg.github.com` for GitHub Packages, which needs the package name scoped to the owner (`@{{owner}}/{{name}}`). Without it, [releases](CONTRIBUTING.md#automatic-release) are off. Releases to npm also need the `NPM_TOKEN` secret, unless "Publish release" is a trusted publisher of the package (see [Repository setup](CONTRIBUTING.md#repository-setup)).
  <!-- /part:publish -->
  <!-- part:client -->
  <!-- part:server -->
- `SERVER_URL`: Address of the server that the demo calls. Unset by default, which calls `http://localhost:8080`. A manual run of "Publish demo" can override it with its `SERVER_URL` input.
  <!-- /part:server -->
  <!-- /part:client -->

Apart from the credentials of bots, the repository variables come from the [`variables`](https://github.com/nevoland/setup-github#repository-settings) of `.github/repository-settings.json`: `npm run setup:github` sets them, and deletes the ones that the file doesn't list.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) describes how to set up and test this project, and the conventions its code follows.
