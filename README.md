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

- **Database**: Drizzle ORM for Cloudflare D1 and SQLite (`@slotform/db`).
- **Auth**: Better Auth integration, RBAC, access control (`@slotform/auth`).
- **API**: Hono + oRPC behind an operation builder with auth, rate limiting, and a typed client (`@slotform/api`).
- **Web**: React on Vite with TanStack Router file routes, the React Compiler, and the HTML shell (`@slotform/react`).
- **UI**: one design system, `@slotform/ui-core`. On the web its stylesheet, fonts, words and showcase over Tailwind v4 (`@slotform/react-ui`).
- **Tooling**: one `slotform` CLI for init, dev, build, deploy. TypeScript and Biome presets included.

## Status

Slotform is alpha. This table says what the in-repo showcase exercises and what nothing does yet.

| Surface | State |
|---------|-------|
| Showcase app (web): `vite`, `react`, `react-ui`, `screens`, `api`, `cloudflare` target | Exercised by an in-repo app |
| `node` target | Exercised by one consumer outside this repo (a long-running server); no in-repo app uses it |
| Windows | Untested |
| Third-party plugins | Less exercised: supported by design, no known plugin outside this repo |
| Installing from npm | Verify with the [registry smoke check](#after-publishing) |

The Expo plugin generates native app infrastructure, not a component library. See [phone screens](plugins/expo/guide/add-a-phone-screen.md).

## Documentation

- [`docs/product.md`](docs/product.md): what the framework is for.
- [Roadmap](docs/roadmap.md): planned changes. The [framework review](docs/roadmaps/redesign.md) is not the installed API.
- Each package's `README.md`: its install, guide pages and exports.
- The guide pages, how to build on Slotform, in `packages/*/guide/` and `plugins/*/guide/`.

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

## Consumer version move

How a consumer that pinned a Slotform commit (`github:fcalell/slotform#<sha>&path:/plugins/db`) or
links a checkout (`link:../slotform/plugins/db`) moves to a published version once the registry
holds it. The version rule it moves onto is in
[publishing](#the-version-rule). A pin under the old names
(`"@fcalell/plugin-db": "github:fcalell/stack#<sha>&path:/plugins/db"`) moves its names first
([the app's names](docs/roadmaps/consumer-migration.md#the-apps-names)); the `overrides` and `allowBuilds` entries
of step 2 then carry `@fcalell/` and `github.com/fcalell/stack` in place of the names shown.

### Version move steps

1. In the consumer's `package.json`, every `@slotform/*` spec in `dependencies` and
   `devDependencies` becomes the caret of the release:

   ```diff
   -"@slotform/db": "github:fcalell/slotform#55a1add…&path:/plugins/db",
   +"@slotform/db": "^0.1.0",
   ```

   Each required peer of the Slotform packages goes into `dependencies` too
   ([consumer migration](docs/roadmaps/consumer-migration.md#before-you-start), "Required peers").

2. In its `pnpm-workspace.yaml`, delete what only the git route needed and keep the third-party
   verdicts:
   - The `overrides` entries naming `@slotform/*`;
   - `blockExoticSubdeps: false`;
   - The `allowBuilds` keys of the form `"@slotform/<name>@git+https://github.com/fcalell/slotform.git": true`;
   - `childConcurrency` and `networkConcurrency`, which only the git prepares needed.

   Then add `minimumReleaseAgeExclude: ["@slotform/*"]` if it is not there.
3. Run `pnpm install`.
4. Check that the lockfile holds no `github.com/fcalell/slotform`, `github.com/fcalell/stack` or
   `link:` entry and one copy of each Slotform package.
5. Run `slotform generate`, then the consumer's `pnpm check`.

### After the move

`pnpm update "@slotform/*"` moves every Slotform package together. A review round that fixes Slotform
runs `slotform link <checkout>` and `slotform unlink` when it ends, and the pin moves to the next
version.

## Publishing

The owner publishes the public packages to npm.

### The version rule

Every public package carries one version, and a release publishes all of them or none. On `0.x` a breaking change bumps the minor and everything else the patch; from `1.0.0`, semver. The bump goes through changesets: `pnpm changeset` goes with each user-facing change.

### Once per machine

`npm login` as the account that owns the `@slotform` scope, with two-factor on; `pnpm` forwards
npm's one-time-password prompt.

### Steps

`pnpm release` (`scripts/release.ts`) is the whole release. It stops at the first step that fails
or that it cannot decide, and running it again resumes from what the registry and origin actually
hold, never from a version string.

1. **Preflight.** On `master` with a clean tree, `npm whoami` answers, and `git fetch` shows
   origin's `master` contained in `HEAD` (it never pulls: a newer origin is settled by hand after
   any unfinished release).
2. **Resume or version.** With `.release/record.json` (an unfinished release on this machine) the
   run resumes it, only at the revision it records and only for the same package set. Otherwise
   `pnpm install --frozen-lockfile`, then, with changesets pending, `changeset version` (on `0.x` a changeset that declares `major` stops it: [the version rule](#the-version-rule)); the result
   is committed as `chore: release v<version>`, and a change outside the manifests, changelogs,
   changesets and lockfile stops it. The registry is then read for every public package at that
   version: a lookup that fails stops the run, and a version that is already there, on some or all
   packages, with no record of the artifacts it came from, stops it with the list. Any stop or
   interruption before the proof is recorded resets the checkout to the revision it started from, so
   a refused release leaves no local version commit.
3. **Prove.** From the clean revision: `pnpm turbo run build`, `pnpm check`, then the release
   check (`pnpm release:check --no-build --out .release/check`), which ends on the publish dry
   run. The proven tarballs and their sha512 digests are recorded in `.release/` (ignored) with the
   revision.
4. **Reconcile.** Each package is missing, matching (the registry's integrity equals the recorded
   digest), conflicting or unknown, and the local tarball must still match its digest. Anything
   conflicting or unknown stops the run before it publishes or tags, naming each unresolved
   artifact.
5. **Publish** the missing ones, in dependency order, by `npm publish <recorded tarball>`, so the
   registry receives exactly the proven bytes; npm prompts for the one-time password. A failure
   part-way is resumed by running `pnpm release` again.
6. **Verify and record.** Every package must now match its digest. The annotated tag
   `v<version>` must be absent or on the release revision, locally and on origin, then
   `git push --atomic origin <revision>:master refs/tags/v<version>` pushes only that revision and
   tag, and `.release/` is removed.
7. **Smoke.** It points at [After publishing](#after-publishing), which runs once the release is a
   day old.

The release check alone (`pnpm release:check [--out <new dir>]`) packs every public package,
compares the archives with the exact public package set (every export target, the files each
wildcard export and the `guide` and `templates` directories hold in the workspace, bin, license,
no workspace or link range), then, from the packed CLI installed alone, inits each consumer
(`static`, `static-review`: the static app with `screens` and neither `api` nor `query`, `external`: a `slotform plugin init` plugin packed and added from its tarball, `web`,
`node`, with organizations, `native`), installs it frozen, generates, builds and type-checks it, reads its lockfile
(every Slotform package once, from its tarball, none from the registry or a link, exactly the
closure its plugins and the scaffolded presets require and nothing incidental), checks the guide
index lists no missing page, and starts it: the static build's pages, the Node bundle copied out of
the consumer, the worker under `wrangler dev` and the phone's Expo dev server (its Android manifest
and bundle), each answering its paths. `static-review` then runs `slotform screens test --all`, which must execute at least one case. Each consumer then has a linked twin, the same sources
linked to this checkout with `slotform link`, which generates and type-checks (a linked app
refuses `slotform build`), and whose generated files must match the packed consumer's. A twin with a started server then runs on its dev servers (`slotform dev` on ports 8824 and 8825, or `expo start`), and each path the packed start probed must answer with the same status and the same shape (the keys and kinds of a JSON answer, or HTML or text). `--only <consumers>`
diagnoses and certifies nothing.

### After publishing

Once the release is a day old (pnpm refuses a version younger than its `minimumReleaseAge`, 1440
minutes), from an empty directory, follow the [README](#quick-start)'s route: `pnpm add -D @slotform/cli`,
then `pnpm exec slotform init my-app`, which must install, generate and finish. A bad release is never
unpublished; the next patch fixes it.
