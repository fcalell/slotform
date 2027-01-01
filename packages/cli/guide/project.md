# The project

What the CLI's help and errors do not say.

- **`slotform.config.ts` runs in plain Node.** Node strips the types and compiles nothing: no enums, no parameter
  properties, and a relative import names its file (`./theme.ts`). The same holds for `src/schema/` and,
  on the Node target, for everything the server loads.
- **Type-check with `pnpm check` or `tsc -b`.** An app with a worker has a root `tsconfig.json` that only points
  at two projects, so `tsc --noEmit` checks nothing there and passes.
- **In a fresh clone, run `slotform generate` first.** Types, lint rules and the page index live in
  `.slotform/`, which Git ignores.
- **In a pnpm workspace, run commands in the app you want to change.** Each app owns its config, generated
  files, build and deployment. Include app and plugin directories in the workspace before unattended
  setup. In a terminal, setup asks before registering a missing directory.
- **Update every Slotform package together.** Standalone apps use `pnpm update "@slotform/*"`. In a
  workspace, new Slotform dependencies pin the shared release. Update the pins across members together.
  Linking and installation affect the whole workspace. Run recovery from the root or any member.
- **Develop against a checkout.** Install dependencies in both workspaces first. Run `slotform link <checkout>`
  once in the app. It builds the packages the workspace needs and keeps the development installation in
  `.slotform/link/`. The manifests and release lockfile stay yours. To migrate an older link, use the new
  checkout's CLI to link again. Resolve conflicting dependency edits before migrating.
- **Run `slotform dev` as usual.** Development and `slotform screens serve --watch` catch up at startup and
  share a checkout watcher. A failed compilation keeps the last working installation. Fix the source and
  save again. Use `slotform inspect` to see the checkout and pending changes. Stop development and run
  `slotform unlink` before installing, adding or removing dependencies.
- **Release from the lockfile.** A linked build or deploy runs the locked CLI in a clean installation of the
  Git working tree, including uncommitted changes but excluding ignored files. Supply environment settings
  through the process. A missing lockfile or local Slotform dependency blocks release. Development stays linked.
- **Run `slotform recover` after an interrupted change.** For edits it cannot account for, choose
  `--keep` to retain your edits. Keeping a manifest or workspace
  edit lets pnpm update the lockfile unless you also kept the lockfile itself. A kept lockfile is always
  frozen, even with local directory overrides. If installation fails, fix
  the cause and run `slotform recover` again. The journal remembers the exact edits or deletions you
  kept until dependencies are restored. A later change needs a fresh decision. To discard all edits
  to the files in the pending change, including previously kept edits, run `slotform recover --force`
  to restore every original.

## Something in Slotform is missing or broken

1. Look for a newer release: `pnpm outdated "@slotform/*"`.
2. If the newest has it too, make the smallest reproduction you can, with none of the app's data, names or
   credentials, and give it to the app's owner. The owner decides where to report it.
3. A security problem never goes in a public issue. The owner reports it through the
   [Slotform repository's security advisories](https://github.com/fcalell/slotform/security/advisories/new).
