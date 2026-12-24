# The project

What the CLI's help and errors do not say.

- **`slotform.config.ts` runs in plain Node.** Node strips the types and compiles nothing: no enums, no parameter
  properties, and a relative import names its file (`./theme.ts`). The same holds for `src/schema/` and,
  on the Node target, for everything the server loads.
- **Type-check with `pnpm check` or `tsc -b`.** An app with a worker has a root `tsconfig.json` that only points
  at two projects, so `tsc --noEmit` checks nothing there and passes.
- **In a fresh clone, run `slotform generate` first.** Types, lint rules and the page index live in
  `.slotform/`, which Git ignores.
- **Update every Slotform package at once** with `pnpm update "@slotform/*"`.
- **Never commit a linked app.** `slotform link <checkout>` rewrites `package.json`, `pnpm-workspace.yaml` and
  the lockfile until `slotform unlink`. Run `slotform link` again after each build of the checkout: the app has
  a copy.

## Something in Slotform is missing or broken

1. Look for a newer release: `pnpm outdated "@slotform/*"`.
2. If the newest has it too, make the smallest reproduction you can, with none of the app's data, names or
   credentials, and give it to the app's owner. The owner decides where to report it.
3. A security problem never goes in a public issue. The owner reports it through the
   [Slotform repository's security advisories](https://github.com/fcalell/slotform/security/advisories/new).
