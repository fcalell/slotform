# Slotform

Slotform is a TypeScript framework for building React and React Native apps with a shared API on Node.js or Cloudflare Workers.

Define an operation once. A web form, a command-line tool and an MCP client can all call it with the same input validation and access rules. You choose which callers get to use it.

[Quick start](#quick-start) · [Try the showcase](#try-the-showcase) · [Architecture](docs/architecture.md) · [Roadmap](docs/roadmap.md)

**Alpha.** Plugin contracts, generated files and CLI commands can change between minor releases. Keep all Slotform packages on the same version.

## Try the showcase

Use Node.js 24.14 or later and the pnpm version pinned in [package.json](package.json). From a checkout:

```sh
pnpm install
pnpm showcase
```

Open [localhost:3000](http://localhost:3000) and enter a test email address. The sign-in code appears in your terminal, not your inbox.

The [showcase](apps/showcase) pairs a [project list](apps/showcase/src/app/routes/_app/home.tsx) with [server operations](apps/showcase/src/worker/routes/projects.ts). To explore individual components without signing in, run `pnpm stories` and open [Storybook](http://localhost:6006).

## Quick start

For a new project, start with React, Vite and the web components. No database or cloud account required. Run these commands outside the Slotform checkout:

```sh
pnpm dlx @slotform/cli init my-app --plugins vite,react,react-ui
cd my-app
pnpm dev
```

If prompted, accept the suggested name and domain. Open the URL printed by the dev server and change **Welcome** in `src/app/routes/index.tsx`.

## How the pieces fit

To serve React and its API from one Node process, add the API and Node plugins. Here's the resulting `slotform.config.ts`:

```ts
import { api } from "@slotform/api";
import { defineConfig } from "@slotform/cli";
import { node } from "@slotform/node";
import { react } from "@slotform/react";
import { reactUi } from "@slotform/react-ui";
import { vite } from "@slotform/vite";

export default defineConfig({
  app: { name: "my-app", domain: "example.com" },
  plugins: [vite(), react(), reactUi(), api(), node()],
});
```

Plugins exchange typed values through slots. Slotform resolves their dependencies, so the order above doesn't matter. You own the routes and handlers. Slotform regenerates the wiring in `.slotform/`, including `.slotform/guide.md`, an index of the guides for your installed versions.

- [Define an operation](plugins/api/guide/operations.md) and [refresh data after a write](plugins/query/guide/queries.md).
- [Choose a database](plugins/db/guide/database.md) and [add sign-in](plugins/auth/guide/auth.md).
- [Run on Node](plugins/node/guide/server.md), [deploy to Workers](plugins/cloudflare/guide/deploy.md) or [connect an Expo app](plugins/expo/guide/phone.md).

## Contributing

Run `pnpm check` before opening a pull request. Include a [changeset](.changeset/README.md) for user-facing changes. For help, [open an issue](https://github.com/fcalell/slotform/issues) with a minimal reproduction.

[Report security problems privately](https://github.com/fcalell/slotform/security/advisories/new). Include the affected version, impact and steps to reproduce. Only the latest release receives fixes.

<details>
<summary>Release policy for maintainers</summary>

## Publishing

Only the owner publishes. [Release checks](.changeset/README.md) cover the full package set.

### The version rule

All public packages ship together. Before 1.0, breaking changes bump the minor version and other changes bump the patch.

### After publishing

Once the registry release passes pnpm's minimum age, run the [quick start](#quick-start) in an empty directory. Verify the welcome page loads. Correct a bad release with a new version, never by unpublishing.

</details>

[MIT license](LICENSE)
