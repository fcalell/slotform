# slotform

A plugin-driven TypeScript full-stack framework: Hono on Cloudflare Workers or Node, React on Vite, React Native on Expo, Drizzle and Better Auth, behind one `slotform` CLI.

[![status: alpha](https://img.shields.io/badge/status-alpha-orange)](#status)
[![npm](https://img.shields.io/npm/v/@slotform/cli?label=npm)](https://www.npmjs.com/package/@slotform/cli)
[![license: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

> [!WARNING]
> **Alpha.** Slotform is under active development. Plugin slots, generated files and CLI commands may change between minor versions; install by [the version rule](#the-version-rule) and read each release's notes before upgrading. The showcase runs in this repository. Verify changes in external consumers too.

A project is a `slotform.config.ts`, a `domain`, a `plugins` array, and its own business logic:

```ts
import { defineConfig } from "@slotform/cli";
import { db } from "@slotform/db";
import { auth } from "@slotform/auth";
import { api } from "@slotform/api";
import { vite } from "@slotform/vite";
import { react } from "@slotform/react";

export default defineConfig({
  app: { name: "my-app", domain: "example.com" },
  plugins: [
    db({ databaseId: "9a619a0b-..." }),
    auth({ cookies: { prefix: "myapp" }, organization: true }),
    api(),
    vite(),
    react({ description: "My app" }),
  ],
});
```

Plugins coordinate through typed slots in a dataflow graph: each plugin contributes typed values into other plugins' slots and derives values from them, and the framework resolves the graph once per command. The order of plugins in the array does not matter. Every plugin is listed explicitly; `slotform init` adds missing dependencies (picking `react-ui` also adds `react` and `vite`).

## Quick start

Requires Node 24.14 or newer and pnpm. Tested on POSIX systems (Linux, macOS); Windows is untested.

```bash
pnpm add -D @slotform/cli
pnpm exec slotform init my-app
```

`slotform init` prompts for plugins and plugin-specific options, scaffolds the project, and generates `.slotform/`. From inside the project, `slotform dev` starts the plugin-driven dev loop (processes, watchers, schema push).

## What you get

- **Database**: Drizzle ORM for Cloudflare D1, SQLite and PostgreSQL (`@slotform/db`).
- **Auth**: Better Auth integration, RBAC, access control (`@slotform/auth`).
- **API**: Hono + oRPC behind an operation builder with auth, rate limiting, and a typed client (`@slotform/api`).
- **Web**: React on Vite with TanStack Router file routes, the React Compiler, and the HTML shell (`@slotform/react`).
- **UI**: one design system, `@slotform/ui-core`. On the web its stylesheet, fonts and components over Tailwind v4 (`@slotform/react-ui`).
- **Tooling**: one `slotform` CLI for init, dev, build, deploy. TypeScript and Biome presets included.

## Status

Slotform is alpha. This table says what the in-repo showcase exercises and what nothing does yet.

| Surface | State |
|---------|-------|
| Showcase app (web): `vite`, `react`, `react-ui`, `screens`, `api`, `auth`, `db`, `query`, `cloudflare` target | Exercised by an in-repo app |
| `node` target | Exercised by one consumer outside this repo (a long-running server); no in-repo app uses it |
| Windows | Untested |
| Third-party plugins | Less exercised: supported by design, no known plugin outside this repo |
| Installing from npm | Verify with the [registry smoke check](#after-publishing) |

The Expo plugin generates native app infrastructure, not a component library. See [the phone app](plugins/expo/guide/phone.md).

## Documentation

- [`docs/product.md`](docs/product.md): what the framework is for.
- [Roadmap](docs/roadmap.md): planned changes.
- Each package's `README.md`, and the guide pages for building on it, in `packages/*/guide/` and `plugins/*/guide/`.

## Contributing

Read [AGENTS.md](AGENTS.md) for the repository rules and documentation map. Use the pnpm version pinned in `package.json` (`corepack enable`), then run `pnpm install`. The repository's commands:

```bash
pnpm check            # Type-check every package, lint (Biome) and check comments
pnpm build            # Compile every package's src/ to dist/ and build the apps
pnpm showcase         # Build the showcase's dependencies and serve it on :3000
```

In this repo `pnpm install` builds every package through its `prepare`, and `pnpm turbo run build` rebuilds after a source change.

### Commits and pull requests

- The commit scope is the package name without its scope, like `auth`: `fix(auth): reject expired codes`.
- Add a changeset for a user-facing change with `pnpm changeset`. All `@slotform/*` packages are
  versioned together.
- Fill in the pull request template.

By contributing you agree your contribution is licensed under the [MIT License](LICENSE).

## Security

Please do not open a public issue for a security problem. Report it privately through GitHub
Security Advisories on this repository:

<https://github.com/fcalell/slotform/security/advisories/new>

Include the affected package and version, what an attacker can do, and steps to reproduce. You will
get an acknowledgement, and a fix is released with an advisory crediting you unless you prefer
otherwise.

### Supported versions

Slotform is pre-1.0. Only the latest published release of the `@slotform/*` packages receives fixes.

## License

[MIT](LICENSE)

## Moving a consumer

`pnpm update "@slotform/*"` moves every Slotform package together, then `slotform generate` and the consumer's own check. The lockfile must hold one copy of each Slotform package.

To try a fix before it is published, run `slotform link <checkout>` in the consumer, and `slotform unlink` when done. A linked app refuses `slotform build`, and a linked state is never committed.

## Publishing

The owner publishes the public packages to npm.

### The version rule

Every public package carries one version, and a release publishes all of them or none. On `0.x` a breaking change bumps the minor and everything else the patch; from `1.0.0`, semver. The bump goes through changesets: `pnpm changeset` goes with each user-facing change.

### Once per machine

`npm login` as the account that owns the `@slotform` scope, with two-factor on.

### Release

`pnpm release`, on `master` with a clean tree, is the whole release: it versions, proves the packages, publishes the proven files, verifies them on the registry, then tags and pushes. npm asks for the one-time password. The proof needs Chrome or Chromium on `PATH` or its executable in `CHROME_PATH`. It also needs a PostgreSQL server: set `SLOTFORM_RELEASE_POSTGRES` to a URL whose role has `CREATEDB`. It stops at the first step it cannot settle and says why. Run it again to resume: it reads what the registry and origin hold.

`pnpm release:check` rehearses a clean, committed revision in a disposable local clone. It installs from the frozen lockfile, applies pending changesets, builds and checks the candidate, then proves its tarballs in real consumers. With no pending changesets it checks the current version. It does not publish, tag, push or create a release record. Set the same PostgreSQL URL or pass `--skip-postgres` for incomplete coverage.

Use `--only static,node` to diagnose selected consumers in the current checkout, even with uncommitted changes. `--no-build` diagnoses the current checkout using existing build output. Neither rehearses a release. Use `--out <directory>` for logs and tarballs in a new or empty directory and `--keep` to retain consumer dependencies.

### After publishing

Once the release is a day old (pnpm refuses a version younger than its `minimumReleaseAge`, 1440
minutes), follow the [quick start](#quick-start) from an empty directory. It must install, generate and
finish. A bad release is never unpublished; the next patch fixes it.
