# @slotform/cli

## 0.3.0

No changes in this release.

## 0.2.0

### Patch Changes

- e0e62c3: `slotform link` and `slotform unlink` take every Slotform app of the install root together, listed by pnpm, with one backup of the root's yaml and lockfile at the root, and clear each app's Vite and Storybook dependency caches so a relinked checkout is what runs. An app's `pnpm-workspace.yaml` exempts `@slotform/*` from pnpm's `minimumReleaseAge`, so a consumer moves to a release the day it is published.

## 0.1.1

No changes in this release.
