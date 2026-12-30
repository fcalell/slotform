# Slotform changesets

Run `pnpm changeset` for a user-facing change. Select the affected packages and describe what changes for an app developer. The [version rule](../README.md#the-version-rule) applies to the whole release. The showcase is private.

## Release checks

`pnpm release:check` rehearses a committed revision in a disposable clone. It builds and checks the candidate, then installs its tarballs in example projects. It never publishes.

The full check needs Chrome or Chromium on `PATH` or in `CHROME_PATH`, and a `SLOTFORM_RELEASE_POSTGRES` URL for a role with `CREATEDB`. A run with `--skip-postgres`, `--only` or `--no-build` is not a full rehearsal.

**Only the owner runs `pnpm release`.** It publishes to npm, tags the release and pushes. Follow the [registry check](../README.md#after-publishing) after publication.
