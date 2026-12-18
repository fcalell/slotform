# Commands

`slotform` runs every step of the app's lifecycle; the plugins in `slotform.config.ts` decide what each
step does. Run a command from the app's root. Every command but `init` and `slotform plugin init`
takes `--config <path>` (default `slotform.config.ts`), a plugin's own commands included, and
`-h`/`--help` prints a command's usage and flags.

| Command | Run it when |
| --- | --- |
| `slotform init [dir] [--plugins <csv>] [--name <n>] [--domain <d>]` | Starting an app. It installs the picked plugins and the ones they require, asks their questions, then writes the base files, the config and the starter files and runs `generate`. Without a terminal it needs `[dir]` and `--plugins`, and a question with no derivable answer stops it. It refuses a directory that already has a `slotform.config.ts` |
| `slotform add <plugin> [-y]` | Adding a plugin by name (`react`) or package (`@acme/slotform-x`): it installs it and what it requires, asks its questions, shows the plan, writes its starter files, patches the config and `package.json`, installs and regenerates in a fresh process. A plugin that takes the place of one the app has replaces it after asking (`-y` without a terminal); the replaced plugin's files stay yours. A plugin that requires one of several asks which, and fails without a terminal |
| `slotform remove <plugin> [-y]` | Dropping a plugin no other plugin requires: it shows the plan, removes its call and unused import from the config, the packages no remaining plugin declares and your code does not import, and regenerates. Only the files it generated and you left unedited are deleted; starter files, schema, migrations and secrets stay yours |
| `slotform generate [--adopt]` | After editing `slotform.config.ts`, or when `.slotform/` is missing. `dev` and `build` run it first. It records what it wrote in `.slotform/outputs.json`, replaces only those files, removes the ones no longer generated when unedited, and stops on a file it did not generate or that was edited since: move yours aside, or pass `--adopt` to let the plugin replace it |
| `slotform dev` | Working on the app: every plugin's dev process (the worker, the Node server, Vite) runs in one terminal, and the watchers regenerate as files change. In a terminal it shows a task list beside the selected process's output (`↑`/`↓` or `j`/`k` select, `u`/`d` or Page Up/Down scroll, `g`/`G` or Home/End jump to the top and the newest line, `r` restarts the selected process, `o` opens its URL, `q` or Ctrl+C stops); run without one, as an agent's shell runs it, it prints each line prefixed with its process's name. Metro is not one: it runs under `slotform expo dev` (`node_modules/@slotform/expo/guide/builds.md`) |
| `slotform screens dev [--port 6006]` | Designing or changing a web screen: it serves every route in each of its query states from `src/app/fixtures.ts`, with no backend (`node_modules/@slotform/screens/guide/screens.md`) |
| `slotform build` | Building for production. It refuses a linked app: run `slotform unlink` first |
| `slotform deploy [--env <name>]` | Shipping to production or a named environment: it builds, reviews every plugin's check against that target (a refusal stops it before any change), shows the plan, asks to proceed (without a terminal `--yes` approves it), then runs the steps (migrations, seed, the worker) |
| `slotform link <checkout>` | Trying a Slotform fix that is not released: it installs every Slotform package from the built Slotform checkout at `<checkout>`, for every app of the workspace when the app is one of a monorepo, and records the actual pre-link bytes (or absence) of the `package.json` files, `pnpm-workspace.yaml` and `pnpm-lock.yaml` in `.slotform/link/` at the workspace root. It clears each app's Vite and Storybook dependency caches, so the rebuilt code is what runs: run it again after rebuilding the checkout. Commit none of the linked files |
| `slotform unlink` | Done with the checkout: it puts the recorded files back and installs from the lockfile, keeping the record until that install succeeds, and refuses to touch a file edited since the link, for every app the link took, from whichever app it runs in. `slotform add` and `slotform build` refuse a linked app, so unlink first |
| `slotform recover [--force]` | A `slotform add`, `remove` or `init` was interrupted: every later change refuses until this puts back the files it changed and reinstalls. A file edited after the command wrote it is kept and named; `--force` puts the original back over it |
| `slotform <plugin> <command>` | A plugin's own command, such as `slotform db push` |

The app's `package.json` scripts wrap them (`pnpm dev`, `pnpm build`, `pnpm run deploy`,
`pnpm generate`), and `pnpm check` type-checks
and lints the app. `pnpm check` is the check every change ends with.

## Updating Slotform

`package.json` holds a caret range of one version for every `@slotform/*` package, and
`pnpm-lock.yaml` records the version installed. `pnpm update "@slotform/*"` moves them all to Slotform's
latest release together. Never edit a spec or the lockfile by hand.

**Check:** every `@slotform/*` entry in `pnpm-lock.yaml` names the same version.

## What `init` writes

- `package.json` and `pnpm-workspace.yaml`, then the install of every `@slotform/*` package at the
  CLI's version.
- `tsconfig.json` (and, for an app with a worker, `tsconfig.app.json`, `tsconfig.worker.json`
), `biome.json`, `.editorconfig`, `.gitignore` and `slotform.config.ts`, each only when
  missing, and the line in `CLAUDE.md` that imports `.slotform/guide.md`. A plugin a picked plugin requires is picked with it. When a plugin needs exactly one
  of several (the API needs a server target, cloudflare or node), init asks which; without a
  terminal, pick it in `--plugins`.
- For an app (`vite` or `expo`) with a worker (`api` or `db`), the app and the worker are two
  projects under a solution `tsconfig.json` with no files of its own, so `check-types` is
  `tsc -b`. Type-check with `pnpm check` or `tsc -b`, never `tsc --noEmit`: on the solution it
  checks nothing and passes.
- Each plugin's starter files, such as `src/schema/index.ts` or `src/app/routes/index.tsx`. A file
  that exists is never overwritten.

## What `generate` writes

Generated files are listed in `.slotform/outputs.json`; most live under `.slotform/`, a few (the
API's route barrel, Node's service barrel) beside your source. Never edit one: change the config or
the source it reads and regenerate. Other files under `.slotform/`, such as a dev database, are
not generated and generation leaves them alone.

- `.slotform/guide.md`, the index of this guide: one line per page, saying when to open it.
- `.slotform/biome.json`, the lint rules the plugins ship for the app's source, which the app's
  `biome.json` extends: `pnpm lint` needs it, so run `slotform generate` first in a fresh clone.
- Each plugin's generated files: the worker entry, the Vite or Metro config, the stylesheet, the
  typed routes.

**Check:** after `slotform generate`, `.slotform/guide.md` lists a domain for every plugin in the
config that ships pages.
