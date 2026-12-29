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
- **Never commit a linked app.** `slotform link <checkout>` rewrites `package.json`, `pnpm-workspace.yaml` and
  the lockfile until `slotform unlink`. Run `slotform link` again after each build of the checkout: the app has
  a copy.
- **Unlink restores the files from before the first link.** Both unlink and recovery reinstall from the
  frozen lockfile, including for local tarballs. For local directory overrides in `pnpm-workspace.yaml`,
  pnpm can resolve paths relative to different workspace members, so the CLI lets it resolve them and checks
  that the lockfile stays identical. If there was no lockfile, the CLI installs without creating one.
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
