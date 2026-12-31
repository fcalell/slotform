# Slotform changesets

Run `pnpm changeset` for a user-facing change. Select the affected packages and describe what changes for an app developer. The [version rule](../README.md#the-version-rule) applies to the whole release. The showcase is private.

## Release checks

From a clean checkout, run `pnpm release:check` to rehearse the release in a disposable clone. It applies pending changesets, builds and checks the workspace, inspects the public tarballs and runs a publish dry run. It never publishes.

**Only the owner runs `pnpm release`.** Sign in with `npm login` and start on a clean, up-to-date `master`. The command commits the version changes, runs the same package checks and publishes the inspected tarballs. Once npm accepts the uploads, it pushes the commit and tag. New versions can take time to appear on npm. Follow the [registry check](../README.md#after-publishing) after publication.

The release command never rolls back a version commit. If publication has started, keep `.release/` and rerun `pnpm release` from the same commit after resolving the error. It checks which tarballs npm already has before publishing any missing ones.

## Optional integration checks

Neither release command runs example apps. To compare packed and linked installs separately, run `node scripts/prove.ts`. The full suite needs Chrome or Chromium on `PATH` or in `CHROME_PATH`, and a `SLOTFORM_RELEASE_POSTGRES` URL for a role with `CREATEDB`. Use `--only static` to check just the static site or `--skip-postgres` to omit the PostgreSQL app.
