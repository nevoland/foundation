# Foundation

🏛️ Base repository for building JavaScript apps or libraries.

<!-- Delete start -->

> To use this template, clone this repository and rename all "Foundation" instances to the name of your library.
> To publish it as a package, follow [Repository setup](CONTRIBUTING.md#repository-setup).

### Uses

- [Vite](https://vitejs.dev)
- [Vitest](https://vitest.dev)
- [TypeScript](https://www.typescriptlang.org)
- [Oxlint](https://oxc.rs/docs/guide/usage/linter)
- [Oxfmt](https://oxc.rs/docs/guide/usage/formatter)
- [Tailwind](https://tailwindcss.com)
- [Typedoc](https://typedoc.org)
- [NVM](https://github.com/nvm-sh/nvm)
- [Setup GitHub](https://github.com/nevoland/setup-github)

<!-- Delete end -->

## Demo

The demo is published on GitHub Pages at `https://<owner>.github.io/<repo>/`.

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

## Application mode

### Build and run

After the [setup](CONTRIBUTING.md#setup):

- `npm run build:app`
- OPTIONAL: `export ENV_PATH=path/to/extra/dot_env/file`
- `npm start`

### Options

List all environment variables used by the application:

- `CORS_ORIGINS`: Comma-separated origins allowed to call the server from another origin, for example `https://<owner>.github.io`. Unset by default, which allows the same origin only.
- `ENV_PATH`: Path to an optional environment file.
- `LOG_LEVEL`: One of the [supported levels](https://github.com/pinojs/pino/blob/main/docs/api.md#loggerlevels-object) or `"silent"` to disable logging.
- `SERVER_URL`: Address of the server called by the application, without trailing slash, read when building the application or starting the development server. Empty by default, which calls the same origin.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) describes how to set up, test and release this project, and the conventions its code follows.
