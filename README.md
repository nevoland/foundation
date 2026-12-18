# Foundation

🏛️ Base repository for building JavaScript apps or libraries.

<!-- Delete start -->

> To use this template, clone this repository and rename all "Foundation" instances to the name of your project. To publish it as a package, follow [Repository setup](CONTRIBUTING.md#repository-setup).

Built with [Vite](https://vitejs.dev), [Vitest](https://vitest.dev), [TypeScript](https://www.typescriptlang.org), [Oxlint](https://oxc.rs/docs/guide/usage/linter), [Oxfmt](https://oxc.rs/docs/guide/usage/formatter), [Tailwind](https://tailwindcss.com), [Typedoc](https://typedoc.org), [NVM](https://github.com/nvm-sh/nvm), and [Setup GitHub](https://github.com/nevoland/setup-github).

<!-- Delete end -->

The demo is published on GitHub Pages at `https://<owner>.github.io/<repo>/`.

## Library

- List the main features of the library
- Explain how it distinguishes from other libraries

Install [the package](https://www.npmjs.com/package/foundation) with `npm install foundation`, and import everything from its main entry point, an ES module, as described in its [documentation](doc/README.md):

```js
import { add } from "foundation";
```

## Application

After the [setup](CONTRIBUTING.md#setup), build the application with `npm run build:app`, then serve it with `npm start`, which reads each of these environment variables from the environment, else from the file at `ENV_PATH`, else from `.env`:

- `CORS_ORIGINS`: Comma-separated origins allowed to call the server from another origin, for example `https://<owner>.github.io`. Unset by default, which allows the same origin only.
- `ENV_PATH`: Path to an optional environment file.
- `HOSTNAME`: Address that the server listens on. Empty by default, which listens on every address.
- `LOG_LEVEL`: One of the [supported levels](https://github.com/pinojs/pino/blob/main/docs/api.md#loggerlevels-object), or `silent` to disable logging. `info` by default.
- `NODE_ENV`: `production` in `.env`, to serve the built application of `public/`. Any other value serves the application from its sources through Vite, with hot module reload and pretty-printed logs, as `npm run dev` does.
- `PORT`: Port that the server listens on, `8080` in `.env`.
- `SERVER_URL`: Address of the server called by the application, without trailing slash, read when building the application or starting the development server. Empty by default, which calls the same origin.

## Repository variables

The workflows read these variables:

- `BOT_CLIENT_ID`: Client identifier of the `<owner>` GitHub App, stored with its `BOT_PRIVATE_KEY` secret by `setup-github --bots` (see [Bots](https://github.com/nevoland/setup-github#bots)). Without it, Dependabot updates don't merge on their own, "Update Node" doesn't run, and releases use the workflow's token.
- `PACKAGE_REGISTRY`: Address of the registry that releases publish the package to: `https://registry.npmjs.org` for npm, or `https://npm.pkg.github.com` for GitHub Packages, which needs the package name scoped to the owner (`@<owner>/<name>`). Unset by default, which turns [releases](CONTRIBUTING.md#automatic-release) off. Releases to npm also need the `NPM_TOKEN` secret, unless "Publish release" is a trusted publisher of the package (see [Repository setup](CONTRIBUTING.md#repository-setup)).
- `SERVER_URL`: Address of the server that the demo calls. Unset by default, which calls `http://localhost:8080`. A manual run of "Publish demo" can override it with its `SERVER_URL` input.

Set `PACKAGE_REGISTRY` and `SERVER_URL` in the [`variables`](https://github.com/nevoland/setup-github#repository-settings) of `.github/repository-settings.json`, then run `npm run setup:github`: it deletes the repository variables that the file doesn't list, apart from the credentials of bots.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) describes how to set up, test and release this project, and the conventions its code follows.
